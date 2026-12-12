package cn.toside.music.mobile.tv;

import android.app.Activity;
import android.app.UiModeManager;
import android.content.Context;
import android.content.res.Configuration;
import android.view.View;
import android.view.ViewTreeObserver;
import com.facebook.react.ReactPackage;
import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.LifecycleEventListener;
import com.facebook.react.bridge.NativeModule;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.UiThreadUtil;
import com.facebook.react.bridge.WritableMap;
import com.facebook.react.modules.core.DeviceEventManagerModule;
import com.facebook.react.uimanager.ViewManager;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import cn.toside.music.mobile.BuildConfig;

public final class TVPackage implements ReactPackage {
    private static final class TVModule extends ReactContextBaseJavaModule implements LifecycleEventListener {
        private final ReactApplicationContext context;
        private View decor;
        private final ViewTreeObserver.OnGlobalFocusChangeListener observer = (oldView, newView) -> emitFocus(newView);
        TVModule(ReactApplicationContext context) {
            super(context);
            this.context = context;
            context.addLifecycleEventListener(this);
        }
        private boolean enabled() {
            UiModeManager manager = (UiModeManager) context.getSystemService(Context.UI_MODE_SERVICE);
            return BuildConfig.APPLICATION_ID.endsWith(".tv") || (manager != null && manager.getCurrentModeType() == Configuration.UI_MODE_TYPE_TELEVISION);
        }
        @Override public String getName() { return "LXTV"; }
        @Override public Map<String, Object> getConstants() {
            Map<String, Object> values = new HashMap<>();
            values.put("enabled", enabled());
            return values;
        }
        private void emitFocus(View view) {
            if (!enabled() || !context.hasActiveCatalystInstance()) return;
            WritableMap event = Arguments.createMap();
            event.putInt("target", view == null ? View.NO_ID : view.getId());
            context.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter.class).emit("LXTVFocus", event);
        }
        private void detach() {
            if (decor != null && decor.getViewTreeObserver().isAlive()) decor.getViewTreeObserver().removeOnGlobalFocusChangeListener(observer);
            decor = null;
        }
        @Override public void onHostResume() {
            if (!enabled()) return;
            Activity activity = getCurrentActivity();
            if (activity == null) return;
            detach();
            decor = activity.getWindow().getDecorView();
            decor.getViewTreeObserver().addOnGlobalFocusChangeListener(observer);
            emitFocus(decor.findFocus());
        }
        @Override public void onHostPause() { detach(); }
        @Override public void onHostDestroy() { detach(); }
        @ReactMethod public void requestFocusSnapshot() {
            UiThreadUtil.runOnUiThread(() -> {
                Activity activity = getCurrentActivity();
                if (activity != null) emitFocus(activity.getCurrentFocus());
            });
        }
        @Override public void invalidate() {
            context.removeLifecycleEventListener(this);
            UiThreadUtil.runOnUiThread(this::detach);
            super.invalidate();
        }
    }
    @Override public List<NativeModule> createNativeModules(ReactApplicationContext context) {
        return Collections.<NativeModule>singletonList(new TVModule(context));
    }
    @Override public List<ViewManager> createViewManagers(ReactApplicationContext context) {
        return Collections.emptyList();
    }
}
