# fastupload.py — direct-to-R2 uploads (fast, resumable-ish, no login required)
#
# Browser -> R2 directly (presigned URLs), so the Django server never touches the
# file bytes. Small files: one PUT. Big files: multipart, parts uploaded in parallel.
# Login is OPTIONAL: anonymous users can upload; logged-in users also earn points,
# streaks, bonuses and followers get notified.
#
# Flow:  /api/upload/init/  ->  browser PUTs to R2  ->  /api/upload/complete/
import re
import time
import uuid
from datetime import datetime

from django.core import signing
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from botocore.exceptions import ClientError

import app as core
import json

MB = 1024 * 1024
MAX_FILE_SIZE = int(core.env("MAX_UPLOAD_MB", "500")) * MB
SINGLE_PUT_LIMIT = 50 * MB          # <= this: one presigned PUT
PART_SIZE = 16 * MB                 # multipart part size (R2 min is 5 MB)
URL_TTL = 3600                      # presigned URL lifetime (seconds)
TOKEN_MAX_AGE = 24 * 3600
SALT = "fastupload.v1"

_rate = {}
_used_tokens = {}
_RATE_LIMIT = 40                    # inits per window per user/IP
_RATE_WINDOW = 600


def _client_id(request):
    me = core.get_current_user(request)
    if me:
        return f"u:{me['id']}"
    fwd = request.META.get("HTTP_X_FORWARDED_FOR", "")
    ip = fwd.split(",")[0].strip() if fwd else request.META.get("REMOTE_ADDR", "?")
    return f"ip:{ip}"


def _rate_ok(cid):
    now = time.time()
    hits = [t for t in _rate.get(cid, []) if now - t < _RATE_WINDOW]
    if len(hits) >= _RATE_LIMIT:
        _rate[cid] = hits
        return False
    hits.append(now)
    _rate[cid] = hits
    if len(_rate) > 5000:
        for k in [k for k, v in _rate.items() if not v or now - v[-1] > _RATE_WINDOW]:
            _rate.pop(k, None)
    return True


def _body(request):
    try:
        return json.loads(request.body or "{}")
    except Exception:
        return {}


def _err(msg, status=400):
    return JsonResponse({"success": False, "error": msg}, status=status)


@csrf_exempt
def api_upload_init(request):
    if request.method != "POST":
        return _err("POST only", 405)
    if not core.r2_client:
        return _err("Storage is not configured.", 503)

    cid = _client_id(request)
    if not _rate_ok(cid):
        return _err("Too many uploads. Please wait a few minutes.", 429)

    data = _body(request)
    name = str(data.get("filename", "")).strip()
    try:
        size = int(data.get("size", 0))
    except Exception:
        size = 0

    ext = core.os.path.splitext(name)[1].lower()
    if not name or ext not in core.ALLOWED_EXTENSIONS:
        return _err("File type not allowed.")
    if size <= 0:
        return _err("Empty file.")
    if size > MAX_FILE_SIZE:
        return _err(f"File too large (max {MAX_FILE_SIZE // MB} MB).")

    safe = re.sub(r"[^A-Za-z0-9._-]", "_", name)[-120:]
    stored_name = f"{datetime.now().strftime('%Y%m%d_%H%M%S')}_{uuid.uuid4().hex[:8]}_{safe}"
    key = f"notes/{stored_name}"
    ctype = core.get_content_type(name)
    s3 = core.r2_client
    bucket = core.R2_BUCKET_NAME

    try:
        if size <= SINGLE_PUT_LIMIT:
            url = s3.generate_presigned_url(
                "put_object",
                Params={"Bucket": bucket, "Key": key, "ContentType": ctype},
                ExpiresIn=URL_TTL,
            )
            token = signing.dumps({"key": key, "name": name, "size": size, "uid": None, "cid": cid}, salt=SALT)
            return JsonResponse({
                "success": True, "mode": "single", "url": url,
                "content_type": ctype, "token": token,
            })

        mp = s3.create_multipart_upload(Bucket=bucket, Key=key, ContentType=ctype)
        upload_id = mp["UploadId"]
        n_parts = (size + PART_SIZE - 1) // PART_SIZE
        urls = [
            s3.generate_presigned_url(
                "upload_part",
                Params={"Bucket": bucket, "Key": key, "UploadId": upload_id, "PartNumber": i},
                ExpiresIn=URL_TTL,
            )
            for i in range(1, n_parts + 1)
        ]
        token = signing.dumps(
            {"key": key, "name": name, "size": size, "upload_id": upload_id, "cid": cid}, salt=SALT
        )
        return JsonResponse({
            "success": True, "mode": "multipart", "part_size": PART_SIZE,
            "urls": urls, "content_type": ctype, "token": token,
        })
    except ClientError as e:
        print(f"[fastupload] init failed: {e}")
        return _err("Could not start upload.", 500)


def _load_token(request, data):
    try:
        t = signing.loads(data.get("token", ""), salt=SALT, max_age=TOKEN_MAX_AGE)
    except Exception:
        return None
    if t.get("cid") != _client_id(request):
        return None
    return t


@csrf_exempt
def api_upload_abort(request):
    if request.method != "POST":
        return _err("POST only", 405)
    t = _load_token(request, _body(request))
    if not t:
        return _err("Invalid token.", 403)
    try:
        if t.get("upload_id"):
            core.r2_client.abort_multipart_upload(
                Bucket=core.R2_BUCKET_NAME, Key=t["key"], UploadId=t["upload_id"])
        else:
            core.delete_from_r2(t["key"])
    except Exception as e:
        print(f"[fastupload] abort: {e}")
    return JsonResponse({"success": True})


@csrf_exempt
def api_upload_complete(request):
    if request.method != "POST":
        return _err("POST only", 405)
    data = _body(request)
    t = _load_token(request, data)
    if not t:
        return _err("Upload session expired or invalid.", 403)

    key, name, size = t["key"], t["name"], t["size"]
    stored_name = key.split("notes/", 1)[1]
    s3, bucket = core.r2_client, core.R2_BUCKET_NAME

    token_id = data.get("token", "")[-40:]
    if token_id in _used_tokens:
        return _err("This upload was already saved.", 409)

    # ── validate metadata before touching storage ──
    module = str(data.get("module", "")).strip()[:200]
    course = str(data.get("course", "")).strip()[:200]
    description = str(data.get("description", "")).strip()[:2000]
    file_type = data.get("file_type", "notes")
    privacy = data.get("privacy", "public")
    passcode = str(data.get("passcode", "")).strip()
    university = str(data.get("university", "")).strip()
    if university == "Other":
        university = str(data.get("custom_university", "")).strip()
    university = university[:200] or "Not specified"

    if not module or not course:
        return _err("Module and course are required.")
    if file_type not in ("notes", "pastpaper"):
        file_type = "notes"
    if privacy not in ("public", "private"):
        privacy = "public"
    if privacy == "private" and not (passcode.isdigit() and len(passcode) == 4):
        return _err("Private files need a 4-digit passcode.")

    # ── finish multipart + verify what actually landed in R2 ──
    try:
        if t.get("upload_id"):
            parts = sorted(
                [{"PartNumber": int(p["PartNumber"]), "ETag": p["ETag"]} for p in data.get("parts", [])],
                key=lambda p: p["PartNumber"],
            )
            s3.complete_multipart_upload(
                Bucket=bucket, Key=key, UploadId=t["upload_id"], MultipartUpload={"Parts": parts})
        head = s3.head_object(Bucket=bucket, Key=key)
        if int(head.get("ContentLength", -1)) != size:
            core.delete_from_r2(key)
            return _err("Upload was incomplete. Please try again.")
    except Exception as e:
        print(f"[fastupload] complete failed: {e}")
        return _err("Could not finish upload. Please try again.", 500)

    # ── save the note (same row shape as the old upload_view) ──
    me = core.get_current_user(request)
    uploader_id = str(me["id"]) if me else None
    payload = {
        "filename": stored_name, "original_filename": name,
        "module": module, "course": course, "description": description,
        "file_type": file_type, "privacy": privacy,
        "passcode": passcode if privacy == "private" else "",
        "university": university, "uploader": "user",
        "uploaded_at": datetime.now().isoformat(), "file_size": size,
    }
    if uploader_id:
        payload["uploader_id"] = uploader_id
        payload["uploader"] = me["email"]

    try:
        ins = core.supabase.table("notes").insert(payload).execute()
        note_id = ins.data[0]["id"] if ins.data else None
    except Exception as e:
        print(f"[fastupload] insert failed: {e}")
        core.delete_from_r2(key)
        return _err("Could not save the file record.", 500)

    _used_tokens[token_id] = time.time()
    if len(_used_tokens) > 2000:
        cutoff = time.time() - TOKEN_MAX_AGE
        for k in [k for k, v in _used_tokens.items() if v < cutoff]:
            _used_tokens.pop(k, None)

    message = f"✅ {name} uploaded successfully!"
    bonus = None

    # ── logged-in extras only (points, streak, followers, 3-upload bonus) ──
    if uploader_id:
        try:
            core.award_points(uploader_id, "upload", 15, stored_name)
            u = core.supabase.table("users").select("uploads_count").eq("id", uploader_id).execute()
            if u.data:
                core.supabase.table("users").update(
                    {"uploads_count": (u.data[0].get("uploads_count", 0) or 0) + 1}
                ).eq("id", uploader_id).execute()
                core.invalidate_user_cache(user_id=uploader_id)
            core.update_streak(uploader_id, force=True)
        except Exception as e:
            print(f"[fastupload] points failed: {e}")

        if privacy == "public":
            try:
                core.push.notify_followers_async(uploader_id, me, module or name, course, note_id)
            except Exception as e:
                print(f"[fastupload] push failed: {e}")

        try:
            cr = core.supabase.table("notes").select("id", count="exact") \
                .eq("uploader_id", uploader_id).execute()
            total = cr.count if getattr(cr, "count", None) is not None else len(cr.data or [])
            if total > 0 and total % 3 == 0:
                seq, adm, app_pts = 50, 200, 200
                total_bonus = seq + adm + app_pts
                core.award_points(uploader_id, "upload_streak_3", seq, stored_name)
                core.award_points(uploader_id, "admin_bonus", adm, stored_name)
                core.award_points(uploader_id, "app_bonus", app_pts, stored_name)
                core.supabase.table("notifications").insert({
                    "user_id": uploader_id, "actor_id": uploader_id, "type": "bonus",
                    "reference_id": stored_name, "is_read": False,
                    "message": (f"🎉 3-upload streak! +{seq} sequence · +{adm} admin reward · "
                                f"+{app_pts} app bonus = {total_bonus} pts total!"),
                }).execute()
                message = f"✅ Uploaded! 🎉 3-note streak — you earned {total_bonus} bonus points!"
                bonus = {"sequence": seq, "admin": adm, "app": app_pts, "total": total_bonus}
        except Exception as e:
            print(f"[fastupload] bonus failed: {e}")
    else:
        message += " Log in next time to earn points and streaks."

    return JsonResponse({
        "success": True, "message": message, "note_id": note_id,
        "bonus": bonus, "logged_in": bool(uploader_id),
    })
