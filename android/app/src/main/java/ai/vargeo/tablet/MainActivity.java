package ai.vargeo.tablet;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.webkit.*;
import android.widget.Toast;
import androidx.webkit.WebViewAssetLoader;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import androidx.webkit.JavaScriptReplyProxy;
import org.json.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public final class MainActivity extends Activity {
    private static final String PAGE=WebSecurity.LOCAL+"/assets/index.html";
    private WebView local,printView;
    private final ExecutorService io=Executors.newSingleThreadExecutor();
    private boolean aiBusy=false;
    private PendingExport pending;
    private static final class PendingExport {
        final int id;final JavaScriptReplyProxy reply;final byte[] data;
        PendingExport(int i,JavaScriptReplyProxy r,byte[] d){id=i;reply=r;data=d;}
    }
    @Override public void onCreate(Bundle b){
        super.onCreate(b);
        local=new WebView(this);WebSecurity.configure(local,true,true);
        final WebViewAssetLoader assets=new WebViewAssetLoader.Builder().addPathHandler("/assets/",new WebViewAssetLoader.AssetsPathHandler(this)).build();
        local.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return !PAGE.equals(r.getUrl().toString());}
            @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
                Uri u=r.getUrl();
                if(!"GET".equals(r.getMethod())||!"https".equals(u.getScheme())||!"appassets.androidplatform.net".equals(u.getHost())||(u.getPort()!=-1&&u.getPort()!=443))return WebSecurity.denied();
                String p=u.getPath();
                if(!"/assets/index.html".equals(p)&&!"/assets/styles.css".equals(p)&&!"/assets/renderer.js".equals(p))return WebSecurity.denied();
                WebResourceResponse result=assets.shouldInterceptRequest(u);return result==null?WebSecurity.denied():result;
            }
        });
        local.setWebChromeClient(new WebChromeClient(){
            @Override public void onPermissionRequest(PermissionRequest r){r.deny();}
            @Override public void onGeolocationPermissionsShowPrompt(String o,GeolocationPermissions.Callback c){c.invoke(o,false,false);}
        });
        setContentView(local);
        if(!WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)){
            new AlertDialog.Builder(this).setTitle("WebView à mettre à jour").setMessage("Installez la dernière version d'Android System WebView puis relancez VarGéo.AI.").setPositiveButton("Fermer",(d,w)->finish()).show();return;
        }
        WebViewCompat.addWebMessageListener(local,"VarGeoNative",Collections.singleton(WebSecurity.LOCAL),(view,message,origin,isMain,reply)->{
            if(view!=local||!isMain||!WebSecurity.LOCAL.equals(origin.toString())||!PAGE.equals(local.getUrl()))return;
            String value=message.getData();if(value==null||value.length()>13000000)return;
            int id=-1;
            try{
                JSONObject input=new JSONObject(value);id=input.getInt("id");if(id<=0)throw new IOException("Identifiant de requête invalide.");
                handle(id,input.getString("method"),input.getJSONObject("data"),reply);
            }catch(Exception e){failure(reply,id,e);}
        });
        local.loadUrl(PAGE);
    }
    private void post(JavaScriptReplyProxy p,int id,boolean ok,Object data,String error){
        if(isFinishing()||isDestroyed())return;
        try{JSONObject msg=new JSONObject().put("id",id).put("ok",ok);if(ok)msg.put("result",data==null?JSONObject.NULL:data);else msg.put("error",error);p.postMessage(msg.toString());}catch(Exception ignored){}
    }
    private void success(JavaScriptReplyProxy p,int id,Object data){post(p,id,true,data,null);}
    private void failure(JavaScriptReplyProxy p,int id,Throwable e){String m=e.getMessage();if(m==null||m.isEmpty())m="Opération impossible.";post(p,id,false,null,m.substring(0,Math.min(500,m.length())));}
    private interface Task {Object run() throws Exception;}
    private void async(JavaScriptReplyProxy p,int id,Task task,boolean clearBusy){
        io.execute(()->{try{Object result=task.run();runOnUiThread(()->{if(clearBusy)aiBusy=false;success(p,id,result);});}catch(Exception e){runOnUiThread(()->{if(clearBusy)aiBusy=false;failure(p,id,e);});}});
    }
    private void handle(int id,String method,JSONObject d,JavaScriptReplyProxy p) throws Exception {
        switch(method){
            case "portal":startActivity(new Intent(this,PortalActivity.class));success(p,id,true);break;
            case "cloud-status":if(aiBusy)throw new IOException("Analyse IA en cours.");async(p,id,CloudBridge::status,false);break;
            case "cloud-logout":if(aiBusy)throw new IOException("Analyse IA en cours.");async(p,id,()->{CloudBridge.logout();return true;},false);break;
            case "cloud-ask":{
                String text=d.getString("text").trim();if(text.isEmpty()||text.length()>6000)throw new IOException("Message obligatoire, 6000 caractères maximum.");
                if(aiBusy)throw new IOException("Une analyse IA est déjà en cours.");aiBusy=true;
                AlertDialog dialog=new AlertDialog.Builder(this).setTitle("Envoyer à la passerelle IA ?").setMessage("Le texte suivant sera envoyé au serveur VarGéo.AI et à son fournisseur IA :\n\n"+text).setNegativeButton("Annuler",(v,w)->{aiBusy=false;try{success(p,id,new JSONObject().put("cancelled",true));}catch(JSONException ignored){}}).setPositiveButton("Envoyer",(v,w)->async(p,id,()->CloudBridge.ask(text),true)).create();
                dialog.setOnCancelListener(v->{aiBusy=false;try{success(p,id,new JSONObject().put("cancelled",true));}catch(JSONException ignored){}});dialog.show();break;
            }
            case "export":{
                if(pending!=null)throw new IOException("Un export est déjà en cours.");
                String name=d.getString("name"),mime=d.getString("mime"),text=d.getString("text");
                if(!name.matches("[A-Za-z0-9_.-]{1,120}")||!("application/json".equals(mime)&&name.endsWith(".json")||"text/html".equals(mime)&&name.endsWith(".html")))throw new IOException("Type de fichier interdit.");
                byte[] bytes=text.getBytes(StandardCharsets.UTF_8);if(bytes.length>12000000)throw new IOException("Export supérieur à 12 Mo.");
                Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT);i.addCategory(Intent.CATEGORY_OPENABLE);i.setType(mime);i.putExtra(Intent.EXTRA_TITLE,name);
                pending=new PendingExport(id,p,bytes);try{startActivityForResult(i,31);}catch(Exception e){pending=null;throw e;}break;
            }
            case "print":{
                String html=d.getString("text");if(html.getBytes(StandardCharsets.UTF_8).length>1500000)throw new IOException("Note trop longue : utiliser l'export HTML.");
                print(id,p,html);break;
            }
            default:throw new IOException("Opération inconnue.");
        }
    }
    private void print(int id,JavaScriptReplyProxy reply,String html){
        if(printView!=null){failure(reply,id,new IOException("Une impression est déjà ouverte. Relancer l'application pour une nouvelle impression."));return;}
        printView=new WebView(this);WebSecurity.configure(printView,false,false);
        printView.setWebViewClient(new WebViewClient(){
            boolean started=false;
            @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return true;}
            @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){return WebSecurity.denied();}
            @Override public void onPageFinished(WebView v,String url){
                if(started||isDestroyed())return;started=true;
                try{
                    PrintManager manager=(PrintManager)getSystemService(Context.PRINT_SERVICE);
                    if(manager==null)throw new IOException("Service d'impression indisponible.");
                    manager.print("VarGeo-AI - Note de travail",v.createPrintDocumentAdapter("VarGeo-AI"),new PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4).build());
                    success(reply,id,true);
                }catch(Exception e){failure(reply,id,e);if(printView!=null){printView.destroy();printView=null;}}
            }
        });
        printView.loadDataWithBaseURL(null,html,"text/html","UTF-8",null);
    }
    @Override protected void onActivityResult(int request,int result,Intent data){
        super.onActivityResult(request,result,data);
        if(request!=31||pending==null)return;
        PendingExport x=pending;pending=null;
        if(result!=RESULT_OK||data==null||data.getData()==null){success(x.reply,x.id,false);return;}
        Uri uri=data.getData();
        async(x.reply,x.id,()->{try(OutputStream out=getContentResolver().openOutputStream(uri,"wt")){if(out==null)throw new IOException("Fichier inaccessible.");out.write(x.data);return true;}},false);
    }
    @Override protected void onResume(){super.onResume();if(printView!=null){printView.destroy();printView=null;}}
    @Override protected void onDestroy(){io.shutdownNow();if(printView!=null)printView.destroy();if(local!=null){local.stopLoading();local.destroy();}super.onDestroy();}
}
