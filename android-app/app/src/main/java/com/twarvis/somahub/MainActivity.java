package com.twarvis.somahub;

import android.app.Activity;
import android.app.DownloadManager;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.view.Gravity;
import android.view.View;
import android.view.Window;
import android.webkit.CookieManager;
import android.webkit.URLUtil;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

import androidx.swiperefreshlayout.widget.SwipeRefreshLayout;

import com.google.android.material.bottomnavigation.BottomNavigationView;

/** StudentHub Android client: native app chrome around the Student Hub service. */
public class MainActivity extends Activity {
    private static final String HOST = "twarvis.cc.cd";
    private static final String HOME = "https://" + HOST + "/";
    private static final int PICK_FILES = 1;

    private WebView web;
    private ProgressBar bar;
    private LinearLayout offline;
    private SwipeRefreshLayout refresh;
    private BottomNavigationView navigation;
    private ValueCallback<Uri[]> picker;
    private String failedUrl = HOME;
    private boolean changingTab;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().setStatusBarColor(Color.rgb(255, 255, 255));
        getWindow().setNavigationBarColor(Color.rgb(255, 255, 255));
        if (Build.VERSION.SDK_INT >= 23) {
            getWindow().getDecorView().setSystemUiVisibility(
                    View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        }
        buildInterface();
        configureWebView();
        if (saved == null || web.restoreState(saved) == null) {
            web.loadUrl(HOME);
        }
    }

    private void buildInterface() {
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setFitsSystemWindows(true);
        root.setBackgroundColor(Color.WHITE);

        LinearLayout header = new LinearLayout(this);
        header.setOrientation(LinearLayout.HORIZONTAL);
        header.setGravity(Gravity.CENTER_VERTICAL);
        header.setPadding(dp(18), dp(10), dp(16), dp(10));
        header.setBackgroundColor(Color.WHITE);
        TextView brand = new TextView(this);
        brand.setText("StudentHub");
        brand.setTextColor(Color.rgb(14, 91, 58));
        brand.setTextSize(21);
        brand.setTypeface(android.graphics.Typeface.create("sans-serif", android.graphics.Typeface.BOLD));
        header.addView(brand, new LinearLayout.LayoutParams(0, -2, 1));
        TextView subtitle = new TextView(this);
        subtitle.setText("LEARN  ·  SHARE  ·  GROW");
        subtitle.setTextColor(Color.rgb(104, 119, 111));
        subtitle.setTextSize(9);
        subtitle.setLetterSpacing(.08f);
        header.addView(subtitle);
        root.addView(header, new LinearLayout.LayoutParams(-1, dp(58)));

        FrameLayout content = new FrameLayout(this);
        refresh = new SwipeRefreshLayout(this);
        refresh.setColorSchemeColors(Color.rgb(21, 128, 75), Color.rgb(76, 175, 120));
        web = new WebView(this);
        refresh.addView(web, new SwipeRefreshLayout.LayoutParams(-1, -1));
        refresh.setOnRefreshListener(() -> web.reload());
        refresh.setOnChildScrollUpCallback((parent, child) -> web != null && web.canScrollVertically(-1));
        content.addView(refresh, new FrameLayout.LayoutParams(-1, -1));

        bar = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        bar.setMax(100);
        bar.setProgressTintList(android.content.res.ColorStateList.valueOf(Color.rgb(35, 145, 89)));
        content.addView(bar, new FrameLayout.LayoutParams(-1, dp(3), Gravity.TOP));

        offline = new LinearLayout(this);
        offline.setOrientation(LinearLayout.VERTICAL);
        offline.setGravity(Gravity.CENTER);
        offline.setBackgroundColor(Color.rgb(248, 250, 248));
        offline.setPadding(dp(30), dp(30), dp(30), dp(30));
        TextView offlineTitle = new TextView(this);
        offlineTitle.setText("You're offline");
        offlineTitle.setTextSize(22);
        offlineTitle.setTextColor(Color.rgb(20, 45, 32));
        offlineTitle.setTypeface(null, android.graphics.Typeface.BOLD);
        offlineTitle.setGravity(Gravity.CENTER);
        offline.addView(offlineTitle);
        TextView message = new TextView(this);
        message.setText("StudentHub needs an internet connection to sync your notes, profile and community.");
        message.setTextSize(14);
        message.setTextColor(Color.rgb(93, 108, 99));
        message.setGravity(Gravity.CENTER);
        message.setPadding(0, dp(10), 0, dp(18));
        offline.addView(message);
        Button retry = new Button(this);
        retry.setText("Try again");
        retry.setOnClickListener(v -> {
            offline.setVisibility(View.GONE);
            web.loadUrl(failedUrl);
        });
        offline.addView(retry);
        offline.setVisibility(View.GONE);
        content.addView(offline, new FrameLayout.LayoutParams(-1, -1));
        root.addView(content, new LinearLayout.LayoutParams(-1, 0, 1));

        navigation = new BottomNavigationView(this);
        navigation.setBackgroundColor(Color.WHITE);
        navigation.setElevation(dp(10));
        navigation.setLabelVisibilityMode(BottomNavigationView.LABEL_VISIBILITY_LABELED);
        navigation.inflateMenu(R.menu.studenthub_navigation);
        navigation.setOnItemSelectedListener(item -> {
            String path;
            int id = item.getItemId();
            if (id == R.id.nav_home) path = "/";
            else if (id == R.id.nav_community) path = "/community/";
            else if (id == R.id.nav_leaderboard) path = "/leaderboard/";
            else if (id == R.id.nav_quiz) path = "/quiz/";
            else return false;
            String target = "https://" + HOST + path;
            if (!target.equals(web.getUrl())) web.loadUrl(target);
            return true;
        });
        root.addView(navigation, new LinearLayout.LayoutParams(-1, dp(64)));
        setContentView(root);
    }

    private void configureWebView() {
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setLoadsImagesAutomatically(true);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setSupportMultipleWindows(false);
        settings.setMediaPlaybackRequiresUserGesture(true);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, false);

        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setBackgroundColor(Color.WHITE);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return route(request.getUrl());
            }

            @Override
            public void onPageStarted(WebView view, String url, android.graphics.Bitmap favicon) {
                offline.setVisibility(View.GONE);
                refresh.setRefreshing(false);
                syncNavigation(url);
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                refresh.setRefreshing(false);
                syncNavigation(url);
                hideGoogleSignInInApk();
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame()) {
                    failedUrl = request.getUrl().toString();
                    refresh.setRefreshing(false);
                    offline.setVisibility(View.VISIBLE);
                }
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onProgressChanged(WebView view, int progress) {
                bar.setProgress(progress);
                bar.setVisibility(progress < 100 ? View.VISIBLE : View.GONE);
            }

            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (picker != null) picker.onReceiveValue(null);
                picker = callback;
                Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("*/*");
                intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE,
                        params.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE);
                try {
                    startActivityForResult(intent, PICK_FILES);
                } catch (ActivityNotFoundException error) {
                    picker = null;
                    return false;
                }
                return true;
            }
        });
        web.setDownloadListener((url, agent, disposition, type, length) ->
                download(url, agent, disposition, type));
    }


    /**
     * Hide Google OAuth controls only inside this APK's WebView.
     * This is a local presentation change; website files and settings are untouched.
     */
    private void hideGoogleSignInInApk() {
        String script =
                "(function() {" +
                " function hideGoogle() {" +
                "  document.querySelectorAll('.social-btn.google, button.google').forEach(function(el) {" +
                "   var action = (el.getAttribute('onclick') || '').toLowerCase();" +
                "   if (el.classList.contains('google') || action.indexOf('oauthlogin') >= 0 || action.indexOf('oauthsignup') >= 0) {" +
                "    el.style.setProperty('display','none','important');" +
                "    el.setAttribute('aria-hidden','true');" +
                "    var prev = el.previousElementSibling;" +
                "    if (prev && prev.classList.contains('divider')) prev.style.setProperty('display','none','important');" +
                "   }" +
                "  });" +
                " }" +
                " hideGoogle();" +
                " if (!window.__studentHubApkGoogleObserver) {" +
                "  window.__studentHubApkGoogleObserver = new MutationObserver(hideGoogle);" +
                "  window.__studentHubApkGoogleObserver.observe(document.documentElement,{childList:true,subtree:true});" +
                " }" +
                "})();";
        web.evaluateJavascript(script, null);
    }

    private void syncNavigation(String url) {
        if (navigation == null || url == null) return;
        Uri uri = Uri.parse(url);
        String path = uri.getPath() == null ? "/" : uri.getPath();
        int selected = R.id.nav_home;
        if (path.startsWith("/community/") || path.startsWith("/social/")) selected = R.id.nav_community;
        else if (path.startsWith("/leaderboard/")) selected = R.id.nav_leaderboard;
        else if (path.startsWith("/quiz/") || path.startsWith("/daily-quiz/")) selected = R.id.nav_quiz;
        if (navigation.getSelectedItemId() != selected) navigation.setSelectedItemId(selected);
    }

    private boolean route(Uri url) {
        String scheme = url.getScheme() == null ? "" : url.getScheme();
        String host = url.getHost() == null ? "" : url.getHost();
        if (scheme.equals("https") && (host.equals(HOST) || host.equals("www." + HOST)
                || host.endsWith(".supabase.co"))) return false;

        // Google blocks embedded WebViews. Keep OAuth outside the app until native
        // Google Identity credentials and the production OAuth client are configured.
        if (host.equals("accounts.google.com")) {
            Toast.makeText(this, "Google sign-in setup is not complete yet.", Toast.LENGTH_LONG).show();
            return true;
        }
        if (scheme.equals("https") || scheme.equals("http") || scheme.equals("mailto")
                || scheme.equals("tel") || scheme.equals("whatsapp")) {
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, url));
            } catch (ActivityNotFoundException error) {
                Toast.makeText(this, "No app can open this link", Toast.LENGTH_SHORT).show();
            }
        }
        return true;
    }

    private void download(String url, String agent, String disposition, String type) {
        if (!url.startsWith("https://")) {
            Toast.makeText(this, "This download is not supported in the app", Toast.LENGTH_LONG).show();
            return;
        }
        String name = URLUtil.guessFileName(url, disposition, type);
        DownloadManager.Request request = new DownloadManager.Request(Uri.parse(url));
        String cookies = CookieManager.getInstance().getCookie(url);
        if (cookies != null) request.addRequestHeader("Cookie", cookies);
        if (agent != null) request.addRequestHeader("User-Agent", agent);
        request.setTitle(name);
        request.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
        if (Build.VERSION.SDK_INT >= 29) {
            request.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, name);
        } else {
            request.setDestinationInExternalFilesDir(this, Environment.DIRECTORY_DOWNLOADS, name);
        }
        ((DownloadManager) getSystemService(Context.DOWNLOAD_SERVICE)).enqueue(request);
        Toast.makeText(this, "Downloading " + name, Toast.LENGTH_SHORT).show();
    }

    private int dp(int value) {
        return (int) (value * getResources().getDisplayMetrics().density + .5f);
    }

    @Override
    @SuppressWarnings("deprecation")
    protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request != PICK_FILES || picker == null) return;
        Uri[] uris = null;
        if (result == RESULT_OK && data != null) {
            if (data.getClipData() != null) {
                uris = new Uri[data.getClipData().getItemCount()];
                for (int i = 0; i < uris.length; i++) uris[i] = data.getClipData().getItemAt(i).getUri();
            } else if (data.getData() != null) uris = new Uri[]{data.getData()};
        }
        picker.onReceiveValue(uris);
        picker = null;
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        if (web != null) web.saveState(out);
        super.onSaveInstanceState(out);
    }

    @Override
    protected void onPause() {
        super.onPause();
        CookieManager.getInstance().flush();
        if (web != null) web.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) web.onResume();
    }

    @Override
    protected void onDestroy() {
        if (picker != null) picker.onReceiveValue(null);
        if (web != null) {
            web.stopLoading();
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (offline != null && offline.getVisibility() == View.VISIBLE) {
            offline.setVisibility(View.GONE);
        } else if (web != null && web.canGoBack()) {
            web.goBack();
        } else {
            super.onBackPressed();
        }
    }
}
