package ai.vargeo.tablet;

import android.net.Uri;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebResourceResponse;
import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;
import java.util.Collections;

final class WebSecurity {
    static final String LOCAL = "https://appassets.androidplatform.net";
    static final String[] ORIGINS = {"https://vargeo.ai","https://www.vargeo.ai"};
    static boolean portal(Uri u) {
        if (u == null || !"https".equals(u.getScheme()) || u.getUserInfo() != null || (u.getPort()!=-1 && u.getPort()!=443)) return false;
        return "vargeo.ai".equals(u.getHost()) || "www.vargeo.ai".equals(u.getHost());
    }
    static void configure(WebView w, boolean js, boolean storage) {
        WebSettings s=w.getSettings();
        s.setJavaScriptEnabled(js);
        s.setDomStorageEnabled(storage);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setSupportMultipleWindows(false);
        s.setJavaScriptCanOpenWindowsAutomatically(false);
        s.setMediaPlaybackRequiresUserGesture(true);
        s.setGeolocationEnabled(false);
        s.setSaveFormData(false);
        s.setAllowFileAccessFromFileURLs(false);
        s.setAllowUniversalAccessFromFileURLs(false);
        w.setDownloadListener((u,a,c,m,l)->{});
        android.webkit.CookieManager.getInstance().setAcceptThirdPartyCookies(w,false);
    }
    static WebResourceResponse denied(){
        return new WebResourceResponse("text/plain","utf-8",403,"Forbidden",Collections.emptyMap(),new ByteArrayInputStream("Accès bloqué".getBytes(StandardCharsets.UTF_8)));
    }
}
