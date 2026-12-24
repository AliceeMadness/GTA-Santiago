"""Servidor local del juego: python servidor.py [puerto]"""
import http.server,os,sys,threading,webbrowser,functools
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'web'))
class H(http.server.SimpleHTTPRequestHandler):
    protocol_version='HTTP/1.1'
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.js':'text/javascript','.gz':'application/octet-stream','.bin':'application/octet-stream'}
    def end_headers(self):self.send_header('Cache-Control','no-cache');super().end_headers()
    def log_message(self,*a):pass
class S(http.server.ThreadingHTTPServer):
    request_queue_size=128            # el navegador abre muchas conexiones a la vez; con 5 (lo normal) Windows rechaza alguna
    allow_reuse_address=os.name!='nt'  # en Windows permitiría dos servidores en el mismo puerto
if __name__=='__main__':
    args=[a for a in sys.argv[1:] if a.isdigit()];port=int(args[0]) if args else 8123
    for p in range(port,port+20):
        try:s=S(('127.0.0.1',p),H);break
        except OSError:continue
    url=f'http://127.0.0.1:{p}/';print('GTA Santiago en',url,'(Ctrl+C para cerrar)',flush=True)
    if '--no-abrir' not in sys.argv:threading.Timer(.6,webbrowser.open,[url]).start()
    try:s.serve_forever()
    except KeyboardInterrupt:pass
