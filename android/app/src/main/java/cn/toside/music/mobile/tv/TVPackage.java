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
        private final Map<Integer, View> modalRoots = new HashMap<>();
        private void focusFirst(View root) {
            if (root instanceof android.widget.EditText) return;
            if (root.getVisibility() != View.VISIBLE || !root.isEnabled()) return;
            if (root.isFocusable() && root.isClickable()) { root.requestFocus(); return; }
            if (root instanceof android.view.ViewGroup) {
                android.view.ViewGroup group = (android.view.ViewGroup) root;
                for (int i = 0; i < group.getChildCount(); i++) {
                    View child = group.getChildAt(i);
                    focusFirst(child);
                    if (child.hasFocus()) return;
                }
            }
        }
        @ReactMethod public void wireKeyboard(com.facebook.react.bridge.ReadableArray rows, com.facebook.react.bridge.ReadableArray suggestions, boolean focus) {
            com.facebook.react.uimanager.UIManagerModule ui = context.getNativeModule(com.facebook.react.uimanager.UIManagerModule.class);
            if (ui == null) return;
            ui.addUIBlock(manager -> {
                try {
                    for (int y = 0; y < rows.size(); y++) {
                        com.facebook.react.bridge.ReadableArray row = rows.getArray(y);
                        for (int x = 0; x < row.size(); x++) {
                            View key = manager.resolveView(row.getInt(x));
                            key.setNextFocusLeftId(row.getInt(Math.max(0, x - 1)));
                            key.setNextFocusRightId(x + 1 < row.size() ? row.getInt(x + 1) : suggestions.size() > 0 ? suggestions.getInt(0) : key.getId());
                            if (y > 0) { com.facebook.react.bridge.ReadableArray above = rows.getArray(y - 1); key.setNextFocusUpId(above.getInt(Math.min(x, above.size() - 1))); }
                            if (y + 1 < rows.size()) { com.facebook.react.bridge.ReadableArray below = rows.getArray(y + 1); key.setNextFocusDownId(below.getInt(Math.min(x, below.size() - 1))); }
                        }
                    }
                    for (int i = 0; i < suggestions.size(); i++) {
                        View item = manager.resolveView(suggestions.getInt(i));
                        if (rows.size() > 0) { com.facebook.react.bridge.ReadableArray row = rows.getArray(Math.min(i, rows.size() - 1)); item.setNextFocusLeftId(row.getInt(row.size() - 1)); }
                        item.setNextFocusRightId(item.getId());
                        if (i > 0) item.setNextFocusUpId(suggestions.getInt(i - 1));
                        item.setNextFocusDownId(i + 1 < suggestions.size() ? suggestions.getInt(i + 1) : item.getId());
                    }
                    if (focus && rows.size() > 0 && rows.getArray(0).size() > 0) manager.resolveView(rows.getArray(0).getInt(0)).requestFocus();
                } catch (Exception ignored) { }
            });
        }
        @ReactMethod public void attachModal(int tag) {
            com.facebook.react.uimanager.UIManagerModule ui = context.getNativeModule(com.facebook.react.uimanager.UIManagerModule.class);
            if (ui == null) return;
            ui.addUIBlock(manager -> {
                try {
                    View content = manager.resolveView(tag);
                    View root = content.getRootView();
                    View old = modalRoots.put(tag, root);
                    if (old != root) root.getViewTreeObserver().addOnGlobalFocusChangeListener(observer);
                    // Background TouchableWithoutFeedback is removed on TV; select first actual button.
                    content.post(() -> { focusFirst(content); emitFocus(root.findFocus()); });
                } catch (Exception ignored) { }
            });
        }
        @ReactMethod public void detachModal(int tag) {
            UiThreadUtil.runOnUiThread(() -> {
                View root = modalRoots.remove(tag);
                if (root != null && root.getViewTreeObserver().isAlive()) root.getViewTreeObserver().removeOnGlobalFocusChangeListener(observer);
            });
        }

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
            UiThreadUtil.runOnUiThread(() -> {
                for (View root : modalRoots.values()) if (root.getViewTreeObserver().isAlive()) root.getViewTreeObserver().removeOnGlobalFocusChangeListener(observer);
                modalRoots.clear();
            });
            UiThreadUtil.runOnUiThread(this::detach);
            super.invalidate();
        }
    }
    @Override public List<NativeModule> createNativeModules(ReactApplicationContext context) {
        return java.util.Arrays.<NativeModule>asList(new TVModule(context), new TVLanModule(context));
    }
    @Override public List<ViewManager> createViewManagers(ReactApplicationContext context) {
        return Collections.emptyList();
    }
}
