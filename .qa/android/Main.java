package net.revenantai.qa;
import android.app.Activity;
import android.os.Bundle;
import android.webkit.*;
import android.view.View;
import android.util.Log;
import java.util.Scanner;
public class Main extends Activity {
  public void onCreate(Bundle state) {
    super.onCreate(state);
    setShowWhenLocked(true);
    setTurnScreenOn(true);
    getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
    WebView v = new WebView(this);
    v.getSettings().setJavaScriptEnabled(true);
    v.getSettings().setUseWideViewPort(true);
    v.getSettings().setLoadWithOverviewMode(true);
    v.setWebChromeClient(new WebChromeClient() {
      public boolean onConsoleMessage(ConsoleMessage m) { Log.i("MotionQA", m.message()); return true; }
    });
    v.setWebViewClient(new WebViewClient() {
      public void onPageFinished(WebView view, String url) {
        try (Scanner sc = new Scanner(getAssets().open("probe.js"), "UTF-8")) {
          view.evaluateJavascript(sc.useDelimiter("\\A").next(), null);
        } catch(Exception e) { Log.e("MotionQA", "FAIL " + e); }
      }
    });
    setContentView(v);
    v.loadUrl("file:///android_asset/index.html");
  }
}
