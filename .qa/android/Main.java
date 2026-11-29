package net.revenantai.qa;
import android.app.Activity;
import android.os.Bundle;
import android.webkit.*;
import android.view.View;
import android.util.Log;
import java.util.Scanner;
public class Main extends Activity {
  private static Main owner;
  private WebView pane;
  public void onDestroy() {
    if (owner == this) owner = null;
    if (pane != null) {
      pane.setWebChromeClient(null);
      pane.onPause();
    }
    super.onDestroy();
  }
  public void onCreate(Bundle state) {
    super.onCreate(state);
    owner = this;
    setShowWhenLocked(true);
    setTurnScreenOn(true);
    getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_FULLSCREEN);
    WebView v = new WebView(this);
    pane = v;
    v.getSettings().setJavaScriptEnabled(true);
    v.getSettings().setUseWideViewPort(true);
    v.getSettings().setLoadWithOverviewMode(true);
    v.addJavascriptInterface(new Object() {
      @JavascriptInterface public int displayId() { return getWindowManager().getDefaultDisplay().getDisplayId(); }
      @JavascriptInterface public int offset(boolean horizontal) { int[] xy = new int[2]; v.getLocationOnScreen(xy); return xy[horizontal ? 0 : 1]; }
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
      public boolean onConsoleMessage(ConsoleMessage m) { if (owner == Main.this && !isDestroyed() && v.isAttachedToWindow() && v.isShown() && v.getWindowVisibility() == View.VISIBLE) Log.i("MotionQA", m.message()); return true; }
    });
    v.setWebViewClient(new WebViewClient() {
      public void onPageFinished(WebView view, String url) {
        try (Scanner sc = new Scanner(getAssets().open("probe.js"), "UTF-8")) {
          String probe = sc.useDelimiter("\\A").next();
          view.postDelayed(() -> { if (owner == Main.this && !isDestroyed() && view.isAttachedToWindow() && view.isShown() && view.getWindowVisibility() == View.VISIBLE) view.evaluateJavascript(probe, null); }, 12000);
        } catch(Exception e) { Log.e("MotionQA", "FAIL " + e); }
      }
    });
    setContentView(v);
    v.setFocusableInTouchMode(true);
    v.requestFocus();
    v.loadUrl("file:///android_asset/index.html");
  }
}
