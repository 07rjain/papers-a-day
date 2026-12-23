"""Render original diagrams and narration with Pillow and ffmpeg."""
import json, math, sys, subprocess
from functools import lru_cache
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

out = Path("public/videos/foundations")
work = Path(sys.argv[1])
ink, paper, teal, amber, blue, dim = "#122e32", "#fff6df", "#70dfbd", "#ffc270", "#94c9ff", "#315357"
fps = 12

@lru_cache(None)
def font(size, serif):
    face = "DejaVuSerif" if serif else "DejaVuSans"
    return ImageFont.truetype(f"/usr/share/fonts/truetype/dejavu/{face}.ttf", size)

def label(x, y, text, size=30, color=paper, anchor="mm", serif=False):
    draw.text((x,y), str(text), font=font(size,serif), fill=color, anchor=anchor)

def box(x,y,w,h,color,r=12):
    draw.rounded_rectangle((x,y,x+w,y+h), radius=r, fill=color)

def ease(x):
    x = max(0, min(1, x))
    return x*x*(3-2*x)

def diagram(n, scene, beat, p, t):
    # The four narration cues in each scene drive the visual changes.
    s, k = scene, beat
    if n == 1:
        rows = [
            [("Free lunch with Dad","Inbox?")],
            [("Free prize today","Junk"),("Free lunch with Dad","Junk")],
            [("Win a prize","Junk"),("Your prize awaits","Junk"),("Free tonight?","Safe"),("Lunch with Dad","Safe")],
            [("Junk messages","2 of 2"),("Safe messages","0 of 2")],
            [("Rule · free","Safe"),("Model · prize","Junk")],
            [("You won the school prize!","Junk")],
        ][s]
        label(480,177,["From Dad","Rule · contains “free”","Labeled mail","Contains “prize”","“Claim your prize now”","A real award"][s],30,blue)
        for j,(subject,result) in enumerate(rows):
            y = 316 + (j-(len(rows)-1)/2)*62
            slide = ease((t-j*.38)*1.7)
            x = 104-950*(1-slide)
            box(x,y-27,752,54,paper)
            draw.rectangle((x+15,y-13,x+55,y+13),outline=ink,width=2)
            draw.line([(x+15,y-13),(x+35,y+2),(x+55,y-13)],ink,2)
            label(x+77,y,subject,28,ink,"lm")
            if k >= (j if s==4 else 0):
                box(x+605,y-22,140,44,amber if result=="Junk" else teal)
                label(x+675,y,result,26,ink)
        if s==5 and k>0: label(480,406,"A false alarm",32,amber)
    elif n == 2:
        if s in (0,5):
            for j in range(3):
                x = 210+j*270
                y = 325-70*ease((t-j*.55)*1.3)
                color = amber if j==2 else teal
                draw.polygon([(x-90,y-20),(x,y-87),(x+90,y-20)],color)
                box(x-76,y-20,152,76,paper,3)
                for a in range(j+2): box(x-13+(a-(j+1)/2)*34,y,26,42,ink,2)
                label(x,365,f"{j+2} rooms",27)
                label(x,412,"?" if j==2 and s==0 else f"${j+2}00,000",30,color)
        else:
            old, new = [(0,0),(0,50),(50,50),(50,80),(80,120)][s]
            rate = round(old+(new-old)*ease(t*.62))
            label(480,186,f"3 rooms  ×  ${rate:,},000 per room" if rate else "3 rooms  ×  ?",32,blue)
            for j,v in enumerate([rate*3,300]):
                y = 256+j*76
                label(65,y,["Guess","Sale"][j],27,paper,"lm")
                box(172,y-18,max(1,v*1.48),36,[amber,teal][j])
                label(905,y,f"${v*1000:,}",29,paper,"rm")
            if s>=2: label(480,413,f"Loss   ${abs(300-3*rate)*1000:,}",36,amber)
    elif n == 3:
        a,b = [(2,3),(2,3),(2,3),(2,3),(3,3),(5,0)][s]
        for j,(name,val) in enumerate([("Ears",a),("Bark",b)]):
            y = 224+j*154
            color = [teal,blue][j]
            draw.line((260,y,514,301),dim if not val else color,3+val*2)
            if val:
                step = (t*.55+j*.5)%1
                x2,y2 = 260+254*step,y+(301-y)*step
                draw.ellipse((x2-9,y2-9,x2+9,y2+9),fill=paper)
            box(65,y-41,195,82,color)
            label(162,y,name if s<2 else f"{name}  × {val}",29,ink)
        draw.line((530,301,794,301),paper,4)
        draw.ellipse((450,235,582,367),fill=paper)
        label(516,301,"+" if s<2 else a+b,52,ink)
        box(671,252,238,98,teal if a+b>=6 else amber)
        label(790,301,"Dog?" if s<3 else ("Dog" if a+b>=6 else "Below 6"),34,ink)
        if s>=3: label(514,422,"Target ≥ 6",28,amber)
    elif n == 4:
        if s in (3,4):
            for j,(word,color) in enumerate([("dog",teal),("puppy",teal),("car",amber),("truck",amber)]):
                if s==3 and j>1: continue
                y = (247+j*93) if s==3 else 205+j*65
                x = 480 if s==3 else 230
                if s==3:
                    label(372,y,"I took my",32,paper,"rm")
                    label(591,y,"for a walk.",32,paper,"lm")
                else:
                    label(390,y,"leash    walk    bark" if j<2 else "road    wheels    fuel",29,paper,"lm")
                box(x-90,y-26,180,52,color)
                label(x,y,word,30,ink)
        else:
            for j in range(11):
                draw.line((164+j*62,160,164+j*62,440),dim,2)
                draw.line((164,160+j*28,784,160+j*28),dim,2)
            for j,(word,a,b) in enumerate([("dog",2,8),("puppy",3,7),("car",7,2),("truck",8,3)]):
                if s==1 and j>0: continue
                if s==2 and j>=2 and k<2: continue
                q = ease((t-j*.4)/2)
                x = 164+a*62
                y = 440-b*28
                if s==0:
                    x = (204+j*176)*(1-q)+x*q
                    y = 300*(1-q)+y*q
                if s==1:
                    x = 164+a*62*ease((t-2)*.6)
                    y = 440-b*28*ease((t-4)*.5)
                    draw.line([(164,440),(x,440),(x,y)],amber,4)
                c = teal if j<2 else amber
                draw.ellipse((x-9,y-9,x+9,y+9),fill=c)
                side = -1 if j in (0,2) else 1
                txt = word if s==0 else f"{word} [{a}, {b}]"
                label(x+side*18,y,txt,26,c,"rm" if side<0 else "lm")
    else:
        if s<3 or s==5:
            parts = ["The","puppy","…" if s==0 or (s==2 and k<2) else "slept","." if s==1 or s==5 else ""]
            for j,word in enumerate(parts):
                if not word: continue
                x = [135,297,527,744][j]
                y = 254+340*(1-ease((t-.36*j)*1.5))
                w = [146,214,201,80][j]
                box(x,y-44,w,88,[paper,teal,amber,blue][j])
                label(x+w/2,y,word,40,ink)
            label(480,385,["What might come next?","Each piece is a token","Predict → compare → adjust","","","More context → next token"][s],32,blue)
        elif s==3:
            for j,(word,value) in enumerate([("barked",60),("stopped",10),("slept",30)]):
                y = 214+85*j
                label(224,y,word,30,paper,"rm")
                box(252,y-19,max(1,value*8*ease(t-j*.28)),38,[teal,blue,amber][j])
                label(874,y,f"{value}%",31,paper,"rm")
        else:
            for j in range(100):
                x = 172+(j%10)*29
                y = 160+(j//10)*28
                c = teal if j<60 else blue if j<70 else amber
                box(x,y,22,21,c,4)
            for j,(word,c) in enumerate([("60   barked",teal),("10   stopped",blue),("30   slept",amber)]):
                label(538,212+j*64,word,30,c,"lm")
            if k>=2:
                box(176+400*p,386,195,55,amber)
                label(274+400*p,413,"slept",32,ink)

for n in map(int,sys.argv[2:] or range(1,6)):
    scenes = json.loads((work/f"{n}.json").read_text())
    cmd = ["ffmpeg","-v","error","-y","-f","rawvideo","-pix_fmt","rgb24","-s","960x540",
           "-r",str(fps),"-i","-","-i",str(work/f"{n}.wav"),"-c:v","libx264","-preset","veryfast",
           "-crf","20","-pix_fmt","yuv420p","-c:a","aac","-b:a","80k","-movflags","+faststart",str(out/f"{n}.mp4")]
    with subprocess.Popen(cmd,stdin=subprocess.PIPE) as proc:
        for tick in range(math.ceil(scenes[-1][1][-1]*fps)):
            now = tick/fps
            s = next(i for i,(_,times) in enumerate(scenes) if now<times[-1])
            title,times = scenes[s]
            k = next(i for i in range(4) if now<times[i+1])
            img = Image.new("RGB",(960,540),ink)
            draw = ImageDraw.Draw(img)
            label(50,41,f"Papers a Day    /    Foundations    /    0.{n}",23,teal,"lm")
            label(910,41,f"{s+1}  /  6",23,paper,"rm")
            label(480,110,title,43,paper,serif=True)
            diagram(n,s,k,ease(now-times[2]),now-times[0])
            if tick==fps*3: img.save(out/f"{n}.jpg",quality=92)
            proc.stdin.write(img.tobytes())
    if proc.returncode: raise RuntimeError(cmd)
    print(n,flush=True)
