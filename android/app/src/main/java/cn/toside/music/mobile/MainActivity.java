package cn.toside.music.mobile;
import android.os.Bundle;
import android.content.pm.ActivityInfo;
import com.reactnativenavigation.NavigationActivity;
public class MainActivity extends NavigationActivity {
  private java.lang.ref.WeakReference<android.view.View> previousListFocus = new java.lang.ref.WeakReference<>(null);
  private boolean jumpingDown = false;
  private boolean menuJump = false;
  private java.lang.ref.WeakReference<android.view.View> downStartFocus = new java.lang.ref.WeakReference<>(null);
  private long lastSeekAt = 0;
  private android.view.View findNamed(android.view.View view, String name) {
    if (name.equals(view.getTag(com.facebook.react.R.id.view_tag_native_id)) && view.isShown()) return view;
    if (view instanceof android.view.ViewGroup) {
      android.view.ViewGroup group = (android.view.ViewGroup) view;
      for (int i = 0; i < group.getChildCount(); i++) { android.view.View found = findNamed(group.getChildAt(i), name); if (found != null) return found; }
    }
    return null;
  }
  private boolean inside(android.view.View view, android.view.View root) {
    while (view != null) { if (view == root) return true; android.view.ViewParent parent = view.getParent(); view = parent instanceof android.view.View ? (android.view.View) parent : null; }
    return false;
  }
  private android.view.View firstButton(android.view.View root) {
    if (root.isShown() && root.isEnabled() && root.isFocusable() && root.isClickable()) return root;
    if (root instanceof android.view.ViewGroup) {
      android.view.ViewGroup group = (android.view.ViewGroup) root;
      for (int i=0;i<group.getChildCount();i++) { android.view.View found=firstButton(group.getChildAt(i)); if(found!=null)return found; }
    }
    return null;
  }
  private boolean jumpPlayer() {
    android.view.View focused = getCurrentFocus();
    if (focused == null || focused instanceof android.widget.EditText || focused.getRootView() != getWindow().getDecorView()) return false;
    android.view.View bar=findNamed(getWindow().getDecorView(), "tv-player-bar");
    if(bar==null || inside(focused,bar))return false;
    android.view.View target=findNamed(bar,"tv-player-toggle");if(target==null)target=firstButton(bar);if(target==null)return false;
    android.view.View seek = findNamed(bar,"tv-seek");
    target.setNextFocusUpId(focused.getId());
    if (seek != null) { target.setNextFocusLeftId(seek.getId()); seek.setNextFocusDownId(target.getId()); seek.setNextFocusUpId(focused.getId()); }
    previousListFocus=new java.lang.ref.WeakReference<>(focused);
    return target.requestFocus();
  }
  private void seekKey(int delta) {
    com.facebook.react.ReactInstanceManager manager=((MainApplication)getApplication()).getReactNativeHost().getReactInstanceManager();
    com.facebook.react.bridge.ReactContext context=manager.getCurrentReactContext();
    if(context!=null && context.hasActiveCatalystInstance()) context.getJSModule(com.facebook.react.modules.core.DeviceEventManagerModule.RCTDeviceEventEmitter.class).emit("LXTVSeek",delta);
  }
  @Override public boolean dispatchKeyEvent(android.view.KeyEvent event) {
    if(!isTVBuild())return super.dispatchKeyEvent(event);
    int code=event.getKeyCode();boolean down=event.getAction()==android.view.KeyEvent.ACTION_DOWN;
    if(code==android.view.KeyEvent.KEYCODE_DPAD_DOWN && jumpingDown){if(!down)jumpingDown=false;return true;}
    android.view.View focused=getCurrentFocus();
    if(code==android.view.KeyEvent.KEYCODE_MENU && menuJump){if(!down)menuJump=false;return true;}
    if(code==android.view.KeyEvent.KEYCODE_DPAD_DOWN && down && event.getRepeatCount()==0) downStartFocus=new java.lang.ref.WeakReference<>(focused);
    if(code==android.view.KeyEvent.KEYCODE_MENU && focused!=null && !(focused instanceof android.widget.EditText)){
      if(down && event.getRepeatCount()==0 && jumpPlayer()){menuJump=true;return true;}
    }
    if(code==android.view.KeyEvent.KEYCODE_DPAD_DOWN && down && event.getRepeatCount()>=3 && jumpPlayer()) {jumpingDown=true;android.view.View old=downStartFocus.get();if(old!=null)previousListFocus=new java.lang.ref.WeakReference<>(old);return true;}
    if(code==android.view.KeyEvent.KEYCODE_BACK && focused!=null){
      android.view.View bar=findNamed(getWindow().getDecorView(),"tv-player-bar");
      android.view.View old=previousListFocus.get();
      if(bar!=null && inside(focused,bar) && old!=null && old.isAttachedToWindow() && old.isShown()){
        if(!down){old.requestFocus();previousListFocus.clear();}return true;
      }
    }
    if(focused!=null && "tv-seek".equals(focused.getTag(com.facebook.react.R.id.view_tag_native_id)) && (code==android.view.KeyEvent.KEYCODE_DPAD_LEFT || code==android.view.KeyEvent.KEYCODE_DPAD_RIGHT)){
      if(down && (event.getRepeatCount()==0 || android.os.SystemClock.uptimeMillis()-lastSeekAt>=180)) {
        lastSeekAt=android.os.SystemClock.uptimeMillis();
        int step=event.getRepeatCount()>=5 ? 30 : 10;
        seekKey(code==android.view.KeyEvent.KEYCODE_DPAD_LEFT ? -step : step);
      }
      return true;
    }
    return super.dispatchKeyEvent(event);
  }
  private boolean isTVBuild() { return BuildConfig.APPLICATION_ID.endsWith(".tv"); }
  @Override public void onCreate(Bundle savedInstanceState) {
    super.onCreate(savedInstanceState);
    if (isTVBuild()) setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_LANDSCAPE);
  }
  @Override public void setRequestedOrientation(int requestedOrientation) {
    super.setRequestedOrientation(isTVBuild() ? ActivityInfo.SCREEN_ORIENTATION_LANDSCAPE : requestedOrientation);
  }
}
