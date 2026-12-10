package com.p4ul92.gimnasiorutinas;

import android.content.Context;
import java.io.*;
import java.net.*;
import java.security.MessageDigest;
import java.util.Locale;
import java.util.concurrent.atomic.AtomicBoolean;

/** One pinned, verified model in app-private storage. No arbitrary URL or path from JS. */
final class GemmaModelStore {
    static final long SIZE = 2588147712L;
    static final String SHA = "181938105e0eefd105961417e8da75903eacda102c4fce9ce90f50b97139a63c";
    static final String URL = "https://huggingface.co/litert-community/gemma-4-E2B-it-litert-lm/resolve/2e12bfd869b2962984f97a1f2a26807316d534cc/gemma-4-E2B-it.litertlm";
    final File directory, model, part, receipt;
    interface Progress { void update(String phase, long bytes); }
    GemmaModelStore(Context context) {
        directory = new File(context.getNoBackupFilesDir(), "gemma4-e2b");
        if (!directory.isDirectory() && !directory.mkdirs()) throw new IllegalStateException("No se pudo preparar el almacenamiento de Gemma.");
        model = new File(directory,"model.litertlm"); part = new File(directory,"model.part"); receipt = new File(directory,"verified.txt");
    }
    boolean ready() {
        try (BufferedReader r = new BufferedReader(new FileReader(receipt))) {
            return model.length()==SIZE && (SHA+":"+model.lastModified()).equals(r.readLine());
        } catch (IOException e) { return false; }
    }
    long downloaded() { return ready()?SIZE:part.length(); }
    static String digest(File file, AtomicBoolean stop, Progress progress) throws Exception {
        MessageDigest md=MessageDigest.getInstance("SHA-256"); long count=0,last=0;
        try(InputStream in=new BufferedInputStream(new FileInputStream(file))) {
            byte[] buffer=new byte[1024*1024];int n;
            while((n=in.read(buffer))!=-1) {
                if(stop.get())throw new InterruptedIOException("Preparación pausada");
                md.update(buffer,0,n);count+=n;
                if(count-last>=16*1024*1024){progress.update("verifying",count);last=count;}
            }
        }
        StringBuilder hex=new StringBuilder();for(byte b:md.digest())hex.append(String.format(Locale.ROOT,"%02x",b&255));return hex.toString();
    }
    private HttpURLConnection open(long offset) throws Exception {
        java.net.URL next=new java.net.URL(URL);
        for(int i=0;i<8;i++) {
            if(!"https".equals(next.getProtocol()))throw new IOException("La descarga requiere HTTPS.");
            HttpURLConnection c=(HttpURLConnection)next.openConnection();c.setInstanceFollowRedirects(false);c.setConnectTimeout(20000);c.setReadTimeout(20000);
            c.setRequestProperty("Accept-Encoding","identity");if(offset>0)c.setRequestProperty("Range","bytes="+offset+"-");
            int code=c.getResponseCode();
            if(code>=300 && code<400){String location=c.getHeaderField("Location");c.disconnect();if(location==null)throw new IOException("Redirección inválida.");next=new java.net.URL(next,location);continue;}
            return c;
        }
        throw new IOException("Demasiadas redirecciones al descargar el modelo.");
    }
    void prepare(AtomicBoolean stop, Progress progress) throws Exception {
        if(ready())return;
        // Recover a process death after the rename but before its receipt.
        if(model.exists()){
            if(!part.exists()){if(!model.renameTo(part))throw new IOException("No se pudo recuperar el modelo guardado.");}
            else if(!model.delete())throw new IOException("No se pudo reparar el archivo anterior.");
        }
        if(part.length()>SIZE && !part.delete())throw new IOException("No se pudo reiniciar una descarga inválida.");
        long offset=part.length();
        if(directory.getUsableSpace()<SIZE-offset+256L*1024*1024)throw new IOException("Libera espacio: Gemma necesita 2,59 GB más espacio temporal de trabajo.");
        if(offset<SIZE) {
            HttpURLConnection c=open(offset);
            try {
                int code=c.getResponseCode();
                if(code==200)offset=0;
                else if(code==206){String range=c.getHeaderField("Content-Range");if(range==null||!range.startsWith("bytes "+offset+"-")||!range.endsWith("/"+SIZE))throw new IOException("El servidor devolvió un rango inesperado.");}
                else throw new IOException("No se pudo descargar Gemma (HTTP "+code+"). Puedes reanudar después.");
                long count=offset,lastTime=0;
                try(InputStream in=c.getInputStream();FileOutputStream out=new FileOutputStream(part,offset>0)) {
                    byte[] buffer=new byte[256*1024];int n;
                    while((n=in.read(buffer))!=-1){
                        if(stop.get())throw new InterruptedIOException("Preparación pausada");
                        count+=n;if(count>SIZE)throw new IOException("El modelo supera el tamaño esperado.");out.write(buffer,0,n);
                        long now=System.currentTimeMillis();if(now-lastTime>350){progress.update("downloading",count);lastTime=now;}
                    }
                    out.getFD().sync();
                }
            } finally {c.disconnect();}
        }
        if(part.length()!=SIZE)throw new IOException("Descarga incompleta. Puedes reanudar sin perder lo descargado.");
        progress.update("verifying",0);
        if(!SHA.equals(digest(part,stop,progress))){if(!part.delete())throw new IOException("El archivo no es válido; no se pudo eliminar.");throw new IOException("La verificación de Gemma falló. Vuelve a descargar el modelo.");}
        if(model.exists()&&!model.delete())throw new IOException("No se pudo reemplazar el modelo anterior.");
        if(!part.renameTo(model))throw new IOException("No se pudo guardar el modelo verificado.");
        try(FileWriter w=new FileWriter(receipt)){w.write(SHA+":"+model.lastModified());}
    }
}
