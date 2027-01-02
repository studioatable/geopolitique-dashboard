package fr.tribus.pagaille;

import android.app.Activity;
import android.content.res.AssetManager;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Collections;

/**
 * Coquille du jeu : une WebView fermée qui lit uniquement les fichiers de l'APK.
 * Le domaine virtuel n'existe pas : toute adresse est servie depuis les assets, le reste reçoit un 404.
 * Aucun pont JavaScript vers Android n'est exposé.
 */
public class MainActivity extends Activity {
    private static final String HOST = "jeu.invalid";
    private static final String HOME = "https://" + HOST + "/index.html";
    private WebView web;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        load();
    }

    private void load() {
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setAllowFileAccessFromFileURLs(false);
        s.setAllowUniversalAccessFromFileURLs(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setGeolocationEnabled(false);
        s.setSaveFormData(false);
        s.setSupportMultipleWindows(false);
        s.setJavaScriptCanOpenWindowsAutomatically(false);
        s.setBlockNetworkLoads(true);
        s.setMediaPlaybackRequiresUserGesture(true);
        s.setTextZoom(100);
        WebView.setWebContentsDebuggingEnabled(false);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setBackgroundColor(0xff1b95e0);
        web.setFitsSystemWindows(true);
        web.setWebViewClient(new Client());
        setContentView(web);
        web.loadUrl(HOME);
    }

    private final class Client extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            String path = u.getPath();
            if ("https".equals(u.getScheme()) && HOST.equals(u.getHost()) && path != null && !path.contains("..") && "GET".equals(r.getMethod())) {
                try {
                    AssetManager a = getAssets();
                    WebResourceResponse ok = new WebResourceResponse(mime(path), "utf-8", a.open("www" + path, AssetManager.ACCESS_STREAMING));
                    java.util.Map<String, String> head = new java.util.HashMap<String, String>();
                    head.put("X-Content-Type-Options", "nosniff");
                    head.put("Cache-Control", "no-store"); // une mise à jour ne doit jamais afficher une ancienne copie
                    ok.setResponseHeaders(head);
                    return ok;
                } catch (IOException e) { /* fichier absent : 404 ci-dessous */ }
            }
            return new WebResourceResponse("text/plain", "utf-8", 404, "Absent", Collections.<String, String>emptyMap(), new ByteArrayInputStream(new byte[0]));
        }

        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            return !HOST.equals(r.getUrl().getHost()); // toute navigation vers l'extérieur est refusée
        }

        // Le système peut tuer le moteur d'affichage quand la mémoire manque : on relance au lieu de planter.
        public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            if (v == web) { v.destroy(); load(); }
            return true;
        }
    }

    private static String mime(String p) {
        if (p.endsWith(".html")) return "text/html";
        if (p.endsWith(".js")) return "text/javascript";
        if (p.endsWith(".css")) return "text/css";
        if (p.endsWith(".woff2")) return "font/woff2";
        if (p.endsWith(".png")) return "image/png";
        if (p.endsWith(".webmanifest")) return "application/manifest+json";
        return "application/octet-stream";
    }

    @Override public void onBackPressed() {
        web.evaluateJavascript("!!(window.tepBack&&window.tepBack())", new ValueCallback<String>() {
            @Override public void onReceiveValue(String used) { if (!"true".equals(used)) moveTaskToBack(true); }
        });
    }

    @Override protected void onPause() { super.onPause(); web.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); }
    @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }
}
