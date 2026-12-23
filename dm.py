# dm.py — Private student-to-student direct messages (48-hour expiry)
import json
import uuid
from datetime import datetime, timezone

import requests
from django.http import JsonResponse
from django.shortcuts import render
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_GET, require_POST

import app


DM_MAX_LENGTH = 2000
DM_PAGE_LIMIT = 200


def _session(request):
    me = app.get_current_user(request)
    if not me or not me.get("token") or not me.get("profile"):
        return None, None
    headers = {
        "apikey": app.SUPABASE_KEY,
        "Authorization": "Bearer " + me["token"],
        "Content-Type": "application/json",
        "Accept": "application/json",
    }
    return me, headers


def _rest(request, method, table, params=None, payload=None, prefer=None):
    me, headers = _session(request)
    if not me:
        return None, JsonResponse({"error": "login_required"}, status=401)
    if prefer:
        headers["Prefer"] = prefer
    url = app.SUPABASE_URL.rstrip("/") + "/rest/v1/" + table
    try:
        response = requests.request(
            method, url, headers=headers, params=params, json=payload, timeout=12
        )
        if response.status_code >= 400:
            print("[dm] Supabase request failed:", response.status_code, response.text[:400])
            return None, JsonResponse({"error": "message_service_unavailable"}, status=502)
        if response.status_code == 204 or not response.text:
            return [], None
        return response.json(), None
    except Exception as exc:
        print("[dm] request error:", exc)
        return None, JsonResponse({"error": "message_service_unavailable"}, status=502)


def _cleanup_expired(request, user_id):
    # Lazy cleanup for this participant; expiry filtering still hides messages immediately.
    _rest(
        request, "DELETE", "direct_messages",
        params={
            "expires_at": "lt." + datetime.now(timezone.utc).isoformat(),
            "or": "(sender_id.eq.%s,recipient_id.eq.%s)" % (user_id, user_id),
        },
    )


@never_cache
@ensure_csrf_cookie
def social_view(request):
    me = app.get_current_user(request)
    if not me or not me.get("profile"):
        return render(request, "social.html", {"is_authenticated": False, "login_required": True})
    ctx = app.build_view_context(request)
    ctx["username"] = me["profile"].get("username") or ""
    ctx["is_authenticated"] = True
    response = render(request, "social.html", ctx)
    response["Cache-Control"] = "private, no-store"
    return response


@never_cache
@require_GET
def api_dm_inbox(request):
    me, _ = _session(request)
    if not me:
        return JsonResponse({"error": "login_required"}, status=401)
    uid = str(me["id"])
    _cleanup_expired(request, uid)
    rows, error = _rest(request, "GET", "direct_messages", params={
        "select": "id,sender_id,recipient_id,message,created_at,expires_at",
        "or": "(sender_id.eq.%s,recipient_id.eq.%s)" % (uid, uid),
        "expires_at": "gt." + datetime.now(timezone.utc).isoformat(),
        "order": "created_at.desc",
        "limit": str(DM_PAGE_LIMIT),
    })
    if error:
        return error
    conversations = {}
    for row in rows or []:
        other_id = str(row["recipient_id"] if str(row["sender_id"]) == uid else row["sender_id"])
        if other_id not in conversations:
            conversations[other_id] = {
                "user_id": other_id,
                "last_message": row.get("message", ""),
                "created_at": row.get("created_at"),
                "expires_at": row.get("expires_at"),
            }
    if conversations:
        ids = ",".join(conversations.keys())
        profiles, error = _rest(request, "GET", "users", params={
            "select": "id,username,full_name,avatar_url,university",
            "id": "in.(" + ids + ")",
        })
        if error:
            return error
        by_id = {str(p["id"]): p for p in (profiles or [])}
        for uid2, item in conversations.items():
            item["user"] = by_id.get(uid2, {"id": uid2, "username": "student", "full_name": "Student"})
    return JsonResponse({"conversations": list(conversations.values())})


@never_cache
@require_GET
def api_dm_messages(request, user_id):
    me, _ = _session(request)
    if not me:
        return JsonResponse({"error": "login_required"}, status=401)
    try:
        other_id = str(uuid.UUID(user_id))
    except (ValueError, TypeError, AttributeError):
        return JsonResponse({"error": "invalid_user"}, status=400)
    my_id = str(me["id"])
    if other_id == my_id:
        return JsonResponse({"error": "invalid_user"}, status=400)
    _cleanup_expired(request, my_id)
    pair = "(and(sender_id.eq.%s,recipient_id.eq.%s),and(sender_id.eq.%s,recipient_id.eq.%s))" % (
        my_id, other_id, other_id, my_id
    )
    rows, error = _rest(request, "GET", "direct_messages", params={
        "select": "id,sender_id,recipient_id,message,created_at,expires_at",
        "or": pair,
        "expires_at": "gt." + datetime.now(timezone.utc).isoformat(),
        "order": "created_at.asc",
        "limit": str(DM_PAGE_LIMIT),
    })
    if error:
        return error
    profiles, error = _rest(request, "GET", "users", params={
        "select": "id,username,full_name,avatar_url,university",
        "id": "eq." + other_id,
        "limit": "1",
    })
    if error:
        return error
    if not profiles:
        return JsonResponse({"error": "student_not_found"}, status=404)
    return JsonResponse({"messages": rows or [], "user": profiles[0], "my_id": my_id})


@never_cache
@require_POST
def api_dm_send(request):
    me, _ = _session(request)
    if not me:
        return JsonResponse({"error": "login_required"}, status=401)
    try:
        body = json.loads(request.body or "{}")
        if not isinstance(body, dict):
            raise ValueError("JSON object required")
        recipient_id = str(uuid.UUID(str(body.get("recipient_id", ""))))
        raw_message = body.get("message")
        if not isinstance(raw_message, str):
            raise ValueError("Message must be text")
    except (ValueError, TypeError, json.JSONDecodeError):
        return JsonResponse({"error": "invalid_request"}, status=400)
    message = raw_message.strip()
    if not message or len(message) > DM_MAX_LENGTH:
        return JsonResponse({"error": "message_length", "max_length": DM_MAX_LENGTH}, status=400)
    sender_id = str(me["id"])
    if recipient_id == sender_id:
        return JsonResponse({"error": "cannot_message_self"}, status=400)
    profiles, error = _rest(request, "GET", "users", params={
        "select": "id", "id": "eq." + recipient_id, "limit": "1",
    })
    if error:
        return error
    if not profiles:
        return JsonResponse({"error": "student_not_found"}, status=404)
    result, error = _rest(
        request, "POST", "direct_messages",
        payload={"sender_id": sender_id, "recipient_id": recipient_id, "message": message},
        prefer="return=representation",
    )
    if error:
        return error
    return JsonResponse({"success": True, "message": (result or [None])[0]}, status=201)
