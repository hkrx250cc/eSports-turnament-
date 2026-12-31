package com.hkrx250cc.esports;

import android.os.Bundle;
import android.view.Window;
import android.view.WindowManager;
import android.graphics.Color;
import androidx.core.view.WindowCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        Window window = getWindow();

        WindowCompat.setDecorFitsSystemWindows(window, true);

        window.setStatusBarColor(Color.rgb(248, 250, 252));
        window.setNavigationBarColor(Color.rgb(248, 250, 252));

        WindowManager.LayoutParams params = window.getAttributes();
        params.layoutInDisplayCutoutMode =
            WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_NEVER;
        window.setAttributes(params);

        WindowCompat.getInsetsController(window, window.getDecorView())
            .setAppearanceLightStatusBars(true);

        WindowCompat.getInsetsController(window, window.getDecorView())
            .setAppearanceLightNavigationBars(true);
    }
}
