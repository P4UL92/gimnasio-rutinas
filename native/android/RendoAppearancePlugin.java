package com.p4ul92.gimnasiorutinas;

import android.graphics.Color;
import android.graphics.drawable.ColorDrawable;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "RendoAppearance")
public class RendoAppearancePlugin extends Plugin {
    @PluginMethod
    public void setTheme(PluginCall call) {
        String background = call.getString("background", "#f6f7f2");
        if (!background.matches("#[0-9a-fA-F]{6}")) {
            call.reject("Invalid theme color");
            return;
        }
        boolean dark = Boolean.TRUE.equals(call.getBoolean("dark", false));
        getActivity().runOnUiThread(() -> {
            getActivity().getWindow().setBackgroundDrawable(new ColorDrawable(Color.parseColor(background)));
            getActivity().getWindow().getDecorView().setBackgroundColor(Color.parseColor(background));
            WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(getActivity().getWindow(), getActivity().getWindow().getDecorView());
            controller.setAppearanceLightStatusBars(!dark);
            controller.setAppearanceLightNavigationBars(!dark);
            call.resolve();
        });
    }
}
