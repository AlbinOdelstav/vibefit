package se.albin.vibefit;

import android.os.Bundle;
import android.view.View;
import android.webkit.WebView;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;
import java.util.Locale;

public class MainActivity extends BridgeActivity {

    // Last system bar / cutout insets the WebView received, in CSS px.
    private int top, right, bottom, left;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        installInsetsBridge();
    }

    /**
     * Exposes the system bar sizes to CSS as --sys-top/right/bottom/left.
     *
     * Capacitor's SystemBars plugin is supposed to do this (env() and --safe-area-inset-*),
     * but on some phones both came out as 0 and content slid under the status and navigation bars.
     * Here the raw window insets are read and the padding SystemBars may already have put on the
     * decor view is subtracted. theme.css takes the max of all sources, so nothing is counted twice.
     */
    private void installInsetsBridge() {
        if (bridge == null || bridge.getWebView() == null) return;
        WebView webView = bridge.getWebView();

        ViewCompat.setOnApplyWindowInsetsListener(webView, (v, insets) -> {
            // Raw insets from the window, minus whatever padding SystemBars already put on the
            // decor view, so a side is never counted twice and never left at 0 by mistake.
            View decor = getWindow().getDecorView();
            WindowInsetsCompat root = ViewCompat.getRootWindowInsets(decor);
            Insets bars = (root != null ? root : insets).getInsets(
                WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout()
            );
            float density = getResources().getDisplayMetrics().density;
            top = toCss(Math.max(0, bars.top - decor.getPaddingTop()), density);
            right = toCss(Math.max(0, bars.right - decor.getPaddingRight()), density);
            left = toCss(Math.max(0, bars.left - decor.getPaddingLeft()), density);
            // While a docked keyboard is up, SystemBars pads the bottom by the keyboard height.
            bottom = toCss(Math.max(0, bars.bottom - decor.getPaddingBottom()), density);
            inject(webView);
            // Keep the WebView's own inset handling (env(safe-area-inset-*)).
            return ViewCompat.onApplyWindowInsets(v, insets);
        });

        // A new document loses the inline variables, so set them again after each load.
        bridge.addWebViewListener(
            new WebViewListener() {
                @Override
                public void onPageCommitVisible(WebView view, String url) {
                    inject(view);
                    ViewCompat.requestApplyInsets(view);
                }
            }
        );

        ViewCompat.requestApplyInsets(webView);
    }

    private void inject(WebView webView) {
        String js = String.format(
            Locale.US,
            "(function(s){s.setProperty('--sys-top','%dpx');s.setProperty('--sys-right','%dpx');" +
            "s.setProperty('--sys-bottom','%dpx');s.setProperty('--sys-left','%dpx');})(document.documentElement.style);",
            top,
            right,
            bottom,
            left
        );
        webView.post(() -> webView.evaluateJavascript(js, null));
    }

    private static int toCss(int px, float density) {
        return (int) Math.ceil(px / density);
    }
}
