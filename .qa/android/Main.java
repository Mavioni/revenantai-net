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
    getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_FULLSCREEN);
    WebView v = new WebView(this);
    v.getSettings().setJavaScriptEnabled(true);
    v.getSettings().setUseWideViewPort(true);
    v.getSettings().setLoadWithOverviewMode(true);
    v.addJavascriptInterface(new Object() {
      @JavascriptInterface public void tap(final float x, final float y) {
        v.post(() -> {
          long t = android.os.SystemClock.uptimeMillis();
          android.view.MotionEvent down = android.view.MotionEvent.obtain(t, t, android.view.MotionEvent.ACTION_DOWN, x, y, 0);
          android.view.MotionEvent up = android.view.MotionEvent.obtain(t, t + 70, android.view.MotionEvent.ACTION_UP, x, y, 0);
          down.setSource(android.view.InputDevice.SOURCE_TOUCHSCREEN);
          up.setSource(android.view.InputDevice.SOURCE_TOUCHSCREEN);
          v.dispatchTouchEvent(down);
          v.dispatchTouchEvent(up);
          down.recycle(); up.recycle();
        });
      }
    }, "MotionTestHost");
    v.setWebChromeClient(new WebChromeClient() {
      public boolean onConsoleMessage(ConsoleMessage m) { Log.i("MotionQA", m.message()); return true; }
    });
    v.setWebViewClient(new WebViewClient() {
      public void onPageFinished(WebView view, String url) {
        try (Scanner sc = new Scanner(getAssets().open("probe.js"), "UTF-8")) {
          String probe = sc.useDelimiter("\\A").next();
          view.postDelayed(() -> view.evaluateJavascript(probe, null), 12000);
        } catch(Exception e) { Log.e("MotionQA", "FAIL " + e); }
      }
    });
    setContentView(v);
    v.setFocusableInTouchMode(true);
    v.requestFocus();
    v.loadUrl("file:///android_asset/index.html");
  }
}
