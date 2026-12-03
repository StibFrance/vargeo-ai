package ai.vargeo.tablet;

import android.webkit.CookieManager;
import org.json.*;
import java.net.*;
import javax.net.ssl.HttpsURLConnection;
import java.io.*;
import java.nio.charset.StandardCharsets;

final class CloudBridge {
    static final class Session {final String origin,token;Session(String o,String t){origin=o;token=t;}}
    static Session session(){
        for(String o:WebSecurity.ORIGINS){
            String cookies=CookieManager.getInstance().getCookie(o);
            if(cookies==null)continue;
            for(String part:cookies.split(";")){
                String[] kv=part.trim().split("=",2);
                if(kv.length==2&&"vargeo_session".equals(kv[0])&&kv[1].matches("[A-Za-z0-9_-]{20,200}"))return new Session(o,kv[1]);
            }
        }return null;
    }
    static byte[] read(InputStream input,int limit) throws IOException {
        try(InputStream in=input;ByteArrayOutputStream out=new ByteArrayOutputStream()){
            byte[] buf=new byte[8192];int n;while((n=in.read(buf))!=-1){if(out.size()+n>limit)throw new IOException("Réponse trop volumineuse.");out.write(buf,0,n);}return out.toByteArray();
        }
    }
    static JSONObject send(Session s,String path,JSONObject body,boolean logout) throws Exception {
        if(s==null)throw new IOException("Connectez-vous au portail VarGéo.AI.");
        if(!("/api/ai/status".equals(path)||"/api/ai".equals(path)||"/api/auth/logout".equals(path)))throw new IOException("Route interdite.");
        HttpsURLConnection c=(HttpsURLConnection)new URL(s.origin+path).openConnection();
        c.setInstanceFollowRedirects(false);c.setConnectTimeout(15000);c.setReadTimeout(logout?15000:240000);c.setUseCaches(false);
        c.setRequestMethod(body!=null||logout?"POST":"GET");c.setRequestProperty("Accept","application/json");c.setRequestProperty("Cookie","vargeo_session="+s.token);
        try{
            if(body!=null){c.setDoOutput(true);c.setRequestProperty("Content-Type","application/json");byte[] bytes=body.toString().getBytes(StandardCharsets.UTF_8);c.setFixedLengthStreamingMode(bytes.length);try(OutputStream out=c.getOutputStream()){out.write(bytes);}}
            int code=c.getResponseCode();
            if(logout){if(code==200||code==204||code==303||code==302||code==401||code==403)return new JSONObject();throw new IOException("Déconnexion serveur non confirmée.");}
            if(code==401||code==403||code>=300&&code<400)throw new IOException("Session expirée ou accès IA non autorisé. Reconnectez-vous.");
            String ct=c.getContentType();if(ct==null||!ct.toLowerCase(java.util.Locale.ROOT).contains("application/json"))throw new IOException("Réponse inattendue du portail.");
            InputStream in=code>=400?c.getErrorStream():c.getInputStream();if(in==null)throw new IOException("Passerelle indisponible.");
            JSONObject data=new JSONObject(new String(read(in,2000000),StandardCharsets.UTF_8));
            if(code>=400){String e=data.optString("error","Passerelle indisponible.");throw new IOException(e.substring(0,Math.min(300,e.length())));}
            return data;
        }finally{c.disconnect();}
    }
    static JSONObject status() throws Exception {
        Session s=session();
        if(s==null)return new JSONObject().put("connected",false).put("configured",false).put("model",JSONObject.NULL);
        JSONObject d=send(s,"/api/ai/status",null,false);
        return new JSONObject().put("connected",true).put("configured",d.optBoolean("configured",false)).put("model",d.optString("model","")).put("provider",d.optString("provider","gateway"));
    }
    static JSONObject ask(String question) throws Exception {
        JSONObject d=send(session(),"/api/ai",new JSONObject().put("projectId",JSONObject.NULL).put("question",question),false);
        String answer=d.optString("answer","");if(answer.trim().isEmpty())throw new IOException("Réponse IA vide.");
        JSONArray sources=new JSONArray(),src=d.optJSONArray("sources");
        if(src!=null)for(int i=0;i<Math.min(30,src.length());i++){JSONObject a=src.optJSONObject(i);if(a!=null)sources.put(new JSONObject().put("id",a.optString("id")).put("title",a.optString("title")).put("reference",a.optString("reference")).put("page",a.opt("page")==null?JSONObject.NULL:a.opt("page")));}
        return new JSONObject().put("answer",answer.substring(0,Math.min(answer.length(),200000))).put("status",d.optString("status")).put("runId",d.optString("runId")).put("sources",sources);
    }
    static void logout() throws Exception {
        try{Session s=session();if(s!=null)send(s,"/api/auth/logout",null,true);}
        finally{
            CookieManager cm=CookieManager.getInstance();
            // The application stores only VarGéo portal cookies.
            cm.removeAllCookies(null);cm.flush();
        }
    }
}
