package ai.vargeo.tablet;

import android.app.Activity;
import android.app.Instrumentation;
import android.content.Intent;
import android.webkit.WebView;
import androidx.test.platform.app.InstrumentationRegistry;
import org.json.*;
import org.junit.Test;
import java.util.concurrent.*;
import static org.junit.Assert.*;

public class OfflineSmokeTest {
    private final Instrumentation inst=InstrumentationRegistry.getInstrumentation();
    private Activity launch(){
        Intent i=new Intent(inst.getTargetContext(),MainActivity.class);i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return inst.startActivitySync(i);
    }
    private WebView web(Activity a){return (WebView)((android.view.ViewGroup)a.findViewById(android.R.id.content)).getChildAt(0);}
    private String evaluate(Activity a,String code) throws Exception {
        CountDownLatch latch=new CountDownLatch(1);String[] result={null};inst.runOnMainSync(()->web(a).evaluateJavascript(code,v->{result[0]=v;latch.countDown();}));
        assertTrue("JS callback",latch.await(10,TimeUnit.SECONDS));return result[0];
    }
    private void ready(Activity a) throws Exception {
        for(int i=0;i<100;i++){if("true".equals(evaluate(a,"Boolean(window.vargeoDesktop && document.querySelector('.nav button'))")))return;Thread.sleep(150);}
        fail("Interface locale non chargée");
    }
    private JSONObject awaitResult(Activity a,String script) throws Exception {
        evaluate(a,"window.__testResult=null;("+script+").then(x=>window.__testResult={ok:true,data:x}).catch(e=>window.__testResult={ok:false,error:String(e)});true");
        for(int i=0;i<200;i++){
            String raw=evaluate(a,"JSON.stringify(window.__testResult)");
            Object decoded=new JSONTokener(raw).nextValue();
            if(decoded instanceof String&&!decoded.equals("null")){
                JSONObject result=new JSONObject((String)decoded);assertTrue(result.optString("error"),result.getBoolean("ok"));return result;
            }Thread.sleep(150);
        }throw new AssertionError("Moteur local non terminé");
    }
    @Test public void actualReleaseWebViewAndOfflinePersistence() throws Exception {
        Activity a=launch();String project;
        try{
            ready(a);
            JSONObject r=awaitResult(a,"(async()=>{const api=window.vargeoDesktop,c=await api.catalog(),p=await api.createProject('SMOKE-'+Date.now(),'Recette tablette'),m=c.modules.find(m=>m.code==='M35'),inputs=Object.fromEntries(m.fields.map(f=>[f.name,String(f.defaultValue??'')])),saved=await api.calculate(m.slug,inputs,p.id),note=await api.calculate('geo-report',{title:'Note recette',selection:saved.id},p.id),status=await api.cloudStatus();return {count:c.modules.length,project:p.id,settlement:saved.outputs.total_settlement_mm,note:note.outputs.analysis_count,history:(await api.history(p.id)).length,connected:status.connected}})()").getJSONObject("data");
            assertEquals(53,r.getInt("count"));assertTrue(Double.isFinite(r.getDouble("settlement")));assertEquals(1,r.getInt("note"));assertEquals(2,r.getInt("history"));assertFalse(r.getBoolean("connected"));project=r.getString("project");
        }finally{inst.runOnMainSync(a::finish);inst.waitForIdleSync();}
        Activity b=launch();
        try{ready(b);JSONObject r=awaitResult(b,"(async()=>({history:(await window.vargeoDesktop.history("+JSONObject.quote(project)+")).length}))()").getJSONObject("data");assertEquals(2,r.getInt("history"));}
        finally{inst.runOnMainSync(b::finish);}
    }
}
