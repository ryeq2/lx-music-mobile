package cn.toside.music.mobile.tv;

import android.os.Handler;
import android.os.Looper;
import com.facebook.react.bridge.*;
import com.facebook.react.modules.core.DeviceEventManagerModule;
import fi.iki.elonen.NanoHTTPD;
import java.net.*;
import java.security.SecureRandom;
import java.util.*;
import java.util.concurrent.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import org.json.JSONObject;

/** Explicitly opened, short-lived LAN source manager. No access to arbitrary app files. */
public final class TVLanModule extends ReactContextBaseJavaModule {
    private final ReactApplicationContext context;
    private final Map<String, ArrayBlockingQueue<String>> pending = new ConcurrentHashMap<>();
    private final Handler handler = new Handler(Looper.getMainLooper());
    private Server server;
    private String token = "";
    private final Runnable expiry = this::stopInternal;
    private static final int LIMIT = 2 * 1024 * 1024;
    TVLanModule(ReactApplicationContext c) { super(c); context = c; }
    @Override public String getName() { return "LXTVLan"; }
    private synchronized void stopInternal() {
        if (server != null) server.stop();
        server = null; token = "";
        handler.removeCallbacks(expiry);
        for (ArrayBlockingQueue<String> f : pending.values()) f.offer("{\"error\":\"服务已关闭\"}");
        pending.clear();
    }
    @ReactMethod public void stop() { stopInternal(); }
    @ReactMethod public void start(Promise promise) {
        try {
            stopInternal();
            String ip = null;
            Enumeration<NetworkInterface> interfaces = NetworkInterface.getNetworkInterfaces();
            while (interfaces.hasMoreElements()) {
                NetworkInterface n = interfaces.nextElement();
                if (!n.isUp() || n.isLoopback()) continue;
                Enumeration<InetAddress> addresses = n.getInetAddresses();
                while (addresses.hasMoreElements()) {
                    InetAddress a = addresses.nextElement();
                    if (a instanceof Inet4Address && a.isSiteLocalAddress()) {
                        ip = a.getHostAddress();
                        if (n.getName().startsWith("wlan") || n.getName().startsWith("eth")) break;
                    }
                }
                if (ip != null && (n.getName().startsWith("wlan") || n.getName().startsWith("eth"))) break;
            }
            if (ip == null) throw new IOException("未找到局域网 IPv4 地址，请连接 Wi-Fi 或网线");
            byte[] random = new byte[16]; new SecureRandom().nextBytes(random);
            StringBuilder value = new StringBuilder(); for (byte b : random) value.append(String.format("%02x", b & 255));
            token = value.toString();
            // Bind only the chosen LAN interface, not a public interface.
            for (int p = 9527; p < 9538; p++) {
                Server candidate = new Server(ip, p);
                try { candidate.start(NanoHTTPD.SOCKET_READ_TIMEOUT, false); server = candidate; break; }
                catch (IOException ex) { candidate.stop(); }
            }
            if (server == null) throw new IOException("9527–9537 端口均不可用");
            handler.postDelayed(expiry, 15 * 60 * 1000);
            WritableMap result = Arguments.createMap();
            result.putString("url", "http://" + ip + ":" + server.getListeningPort() + "/#" + token);
            result.putInt("expiresIn", 900);
            promise.resolve(result);
        } catch (Exception e) { stopInternal(); promise.reject("LAN_START", e.getMessage(), e); }
    }
    @ReactMethod public void respond(String id, String json) {
        ArrayBlockingQueue<String> future = pending.remove(id);
        if (future != null) future.offer(json);
    }
    private String execute(String action, String body) throws Exception {
        String id = UUID.randomUUID().toString();
        ArrayBlockingQueue<String> future = new ArrayBlockingQueue<>(1); pending.put(id, future);
        WritableMap event = Arguments.createMap();event.putString("id",id);event.putString("action",action);event.putString("body",body);
        context.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter.class).emit("LXTVLanRequest", event);
        try { String response = future.poll(20, TimeUnit.SECONDS); if(response == null) throw new IOException("电视处理超时"); return response; } finally { pending.remove(id); }
    }
    @Override public void invalidate() { stopInternal(); super.invalidate(); }
    private String fetchSource(String address) throws Exception {
        URL url = new URL(address);
        for (int redirects = 0; redirects < 6; redirects++) {
            if (!url.getProtocol().equals("https") && !url.getProtocol().equals("http")) throw new IOException("仅支持 HTTP/HTTPS 链接");
            if (url.getUserInfo() != null) throw new IOException("链接不能包含账号密码");
            HttpURLConnection connection = (HttpURLConnection) url.openConnection();
            connection.setConnectTimeout(10000); connection.setReadTimeout(10000);
            connection.setInstanceFollowRedirects(false);
            connection.setRequestProperty("User-Agent", "LX-Music-TV/1.9.4-tv.3");
            try {
                int status = connection.getResponseCode();
                if (status == 301 || status == 302 || status == 303 || status == 307 || status == 308) {
                    String next = connection.getHeaderField("Location");
                    if (next == null) throw new IOException("重定向缺少地址");
                    URL target = new URL(url, next);
                    if (url.getProtocol().equals("https") && target.getProtocol().equals("http")) throw new IOException("不允许 HTTPS 降级到 HTTP");
                    url = target; continue;
                }
                if (status < 200 || status >= 300) throw new IOException("下载失败：HTTP " + status);
                if (connection.getContentLength() > LIMIT) throw new IOException("源文件超过 2 MB");
                ByteArrayOutputStream bytes = new ByteArrayOutputStream();
                try (InputStream input = connection.getInputStream()) {
                    byte[] buf = new byte[8192]; int count;
                    while ((count = input.read(buf)) != -1) {
                        if (bytes.size() + count > LIMIT) throw new IOException("源文件超过 2 MB");
                        bytes.write(buf, 0, count);
                    }
                }
                return new String(bytes.toByteArray(), StandardCharsets.UTF_8);
            } finally { connection.disconnect(); }
        }
        throw new IOException("重定向次数过多");
    }
    private final class Server extends NanoHTTPD {
        Server(String host, int port) { super(host, port); }
        private Response reply(Response.Status status, String type, String text) {
            Response r = newFixedLengthResponse(status, type, text);
            r.addHeader("Cache-Control", "no-store");
            r.addHeader("X-Content-Type-Options", "nosniff");
            r.addHeader("X-Frame-Options", "DENY");
            r.addHeader("Referrer-Policy", "no-referrer");
            r.addHeader("Content-Security-Policy", "default-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; form-action 'none'; base-uri 'none'");
            return r;
        }
        @Override public Response serve(IHTTPSession s) {
            try {
                // Reject foreign Host and Origin to prevent cross-origin and DNS-rebinding requests.
                String expected = getHostname() + ":" + getListeningPort();
                if (!expected.equalsIgnoreCase(s.getHeaders().get("host"))) return reply(Response.Status.FORBIDDEN,"text/plain","Invalid host");
                String origin = s.getHeaders().get("origin");
                if (origin != null && !("http://"+expected).equalsIgnoreCase(origin)) return reply(Response.Status.FORBIDDEN,"text/plain","Invalid origin");
                if ("/".equals(s.getUri()) && s.getMethod() == Method.GET) {
                    InputStream input = context.getAssets().open("tv-lan.html");
                    ByteArrayOutputStream data = new ByteArrayOutputStream();byte[] buf=new byte[8192];int n;
                    while((n=input.read(buf))!=-1)data.write(buf,0,n);input.close();
                    return reply(Response.Status.OK,"text/html; charset=utf-8",data.toString("UTF-8"));
                }
                if (token.isEmpty() || !java.security.MessageDigest.isEqual(token.getBytes(StandardCharsets.UTF_8),String.valueOf(s.getHeaders().get("x-lx-token")).getBytes(StandardCharsets.UTF_8))) return reply(Response.Status.FORBIDDEN,"application/json","{\"error\":\"访问口令错误或已过期，请重新扫码\"}");
                String action = s.getUri().replace("/api/", "");
                if (!s.getUri().startsWith("/api/") || !Arrays.asList("list","import","import-url","select","delete").contains(action)) return reply(Response.Status.NOT_FOUND,"text/plain","Not found");
                if (!(action.equals("list") ? s.getMethod()==Method.GET : s.getMethod()==Method.POST)) return reply(Response.Status.METHOD_NOT_ALLOWED,"text/plain","Method not allowed");
                String body = "{}";
                if (s.getMethod()==Method.POST) {
                    String lengthHeader=s.getHeaders().get("content-length");
                    if(lengthHeader==null)return reply(Response.Status.BAD_REQUEST,"text/plain","Content-Length required");
                    int size=Integer.parseInt(lengthHeader);
                    if(size<0 || size>LIMIT)return reply(Response.Status.BAD_REQUEST,"text/plain","最多上传 2 MB");
                    ByteArrayOutputStream bytes=new ByteArrayOutputStream();byte[] buf=new byte[8192];int left=size;
                    while(left>0){int read=s.getInputStream().read(buf,0,Math.min(left,buf.length));if(read<0)throw new IOException("Incomplete request");bytes.write(buf,0,read);left-=read;}
                    body=new String(bytes.toByteArray(),StandardCharsets.UTF_8);
                }
                if(pending.size()>=4)return reply(Response.Status.SERVICE_UNAVAILABLE,"text/plain","Busy");
                if (action.equals("import-url")) {
                    JSONObject request = new JSONObject(body);
                    String link = request.optString("url", "").trim();
                    if (link.length() == 0 || link.length() > 4096) throw new IOException("请输入有效的源文件直链");
                    body = new JSONObject().put("script", fetchSource(link)).toString();
                    action = "import";
                }
                return reply(Response.Status.OK,"application/json; charset=utf-8",execute(action,body));
            } catch(Exception e) {
                return reply(Response.Status.INTERNAL_ERROR,"application/json", "{\"error\":"+JSONObject.quote(e.getMessage()==null?"请求失败":e.getMessage())+"}");
            }
        }
    }
}
