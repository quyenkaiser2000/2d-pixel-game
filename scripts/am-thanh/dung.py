"""Dựng một bài trong tiến trình riêng, để nhiều bài chạy cùng lúc."""
import bai,os,sys,time
def run(name):
    t=time.time(); f=bai.S[name]().render(); return f'{name}: {os.path.getsize(f)//1024} KB, dựng {time.time()-t:.0f} giây'
if __name__=='__main__': print(run(sys.argv[1]))
