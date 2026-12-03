package ai.vargeo.tablet;

import android.app.Activity;
import android.os.Bundle;
import android.webkit.*;
import android.widget.*;
import android.view.ViewGroup;
import android.graphics.Color;

public final class PortalActivity extends Activity {
    private WebView portal;
    @Override public void onCreate(Bundle b){
        super.onCreate(b);
        LinearLayout root=new LinearLayout(this);root.setOrientation(LinearLayout.VERTICAL);
        Button back=new Button(this);back.setText("Retour aux calculs locaux");back.setOnClickListener(v->finish());root.addView(back);
        portal=new WebView(this);WebSecurity.configure(portal,true,true);
        portal.setWebChromeClient(new WebChromeClient(){
            @Override public void onPermissionRequest(PermissionRequest r){r.deny();}
            @Override public void onGeolocationPermissionsShowPrompt(String o,GeolocationPermissions.Callback c){c.invoke(o,false,false);}
        });
        portal.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){return !WebSecurity.portal(r.getUrl());}
            @Override public WebResourceResponse shouldInterceptRequest(WebView w,WebResourceRequest r){return WebSecurity.portal(r.getUrl())?null:WebSecurity.denied();}
            @Override public void onReceivedError(WebView w,WebResourceRequest r,WebResourceError e){if(r.isForMainFrame())Toast.makeText(PortalActivity.this,"Connexion indisponible. Les calculs locaux restent utilisables.",Toast.LENGTH_LONG).show();}
        });
        root.addView(portal,new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,0,1));
        setContentView(root);portal.loadUrl("https://vargeo.ai");
    }
    @Override public void onBackPressed(){if(portal!=null&&portal.canGoBack())portal.goBack();else super.onBackPressed();}
    @Override protected void onDestroy(){if(portal!=null){portal.stopLoading();portal.destroy();portal=null;}super.onDestroy();}
}
