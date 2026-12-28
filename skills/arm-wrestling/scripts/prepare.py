"""Prepare local scene inputs and prompts. Python 3.9+, no external packages."""
import argparse
import json
from pathlib import Path
import shutil
import tempfile

BASE = Path(__file__).resolve().parent.parent
CFG = json.loads((BASE / 'references/templates.json').read_text(encoding='utf-8'))
CAPTION = {'ready':'起始三维分镜', 'win':'获胜三维分镜', 'cast':'人物参考', 'base':'待修原图', 'grip':'手肘近景'}
CHECK = """逐项记为通过、需改或被挡住
1. 从袖口沿上臂到肘腕和手，确认两只右手相互握紧，四指回扣，左手不妨碍观察。
2. 两肘贴桌，开局手在中间立起，结束时左边人物在上，右边人物手背贴桌。
3. 负方右肩下沉，胸口和头颈顺着右臂转，眼睛跟着手。
4. 同一场景比较桌沿、两肘、衣服、人物身份、窗格和光线，另记是否适合衔接。
5. 看不清的地方不推定为正确。按实际画面分起始或获胜。"""

def image_path(arg):
    p = Path(arg).expanduser().resolve()
    if not p.is_file() or p.suffix.lower() not in ('.png','.jpg','.jpeg','.webp'):
        raise argparse.ArgumentTypeError('请选择已有的 PNG、JPG 或 WebP 图片')
    with p.open('rb') as src:
        h = src.read(12)
    if not (h.startswith(b'\x89PNG\r\n\x1a\n') or h.startswith(b'\xff\xd8\xff') or (h.startswith(b'RIFF') and h[8:] == b'WEBP')):
        raise argparse.ArgumentTypeError('文件内容与可接受的图片格式不符')
    return p

def prepare():
    ap = argparse.ArgumentParser(description='双右手，画面左侧获胜。生成工作文件，保留图片原件，不调用模型。')
    ap.add_argument('--out', type=Path, required=True, help='新目录或已有空目录')
    ap.add_argument('--shot', choices=['opening','pin','pair','fix','motion'], default='pair')
    ap.add_argument('--cast',type=image_path,help='同一组人物肖像')
    ap.add_argument('--base',type=image_path,help='待修原图')
    ap.add_argument('--no-observer', action='store_true',help='只保留两人')
    for k in CFG['defaults']:
        ap.add_argument('--'+k)
    args=ap.parse_args()
    if args.shot=='fix' and args.base is None:
        ap.error('局部修正需要 --base 待修原图')
    if args.shot!='fix' and args.base:
        ap.error('--base 仅用于 --shot fix')
    if args.shot in ('motion','fix') and args.cast:
        ap.error('此模式只接收两张结构图或待修图，不另加肖像')
    if args.no_observer and args.observer:
        ap.error('--observer 和 --no-observer 不能同时使用')
    dest=args.out.expanduser().resolve()
    if dest.exists() and (not dest.is_dir() or any(dest.iterdir())):
        ap.error('输出目录已占用，请指定一个新目录。已有文件未修改。')
    cfg=dict(CFG['defaults'])
    for k in cfg:
        val=getattr(args,k)
        if val is not None:
            if not val.strip():ap.error(k+' 不能为空')
            cfg[k]=val.strip()
    custom=bool(args.left or args.right or args.observer or args.no_observer)
    shots=['opening','pin'] if args.shot=='pair' else [args.shot]
    dest.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(dir=dest.parent,prefix='grip-') as tmp:
        temp=Path(tmp)
        for shot in shots:
            spec=CFG['prompts'][shot]
            prompt=spec['text']
            keys=list(spec['refs'])
            if 'cast' in keys and (custom and not args.cast):
                keys.remove('cast')
                prompt=prompt.replace('，图二只提供三个人的脸、发型与服装','，人物外观按下文设定').replace('图二只取人物外观和服装。','人物外观按下文设定。')
            if args.no_observer:
                for phrase in ['中间后方是{observer}，','，中间的人笑着看','中间的人开怀大笑。','，后面是{observer}','，后方的人开怀大笑']:
                    prompt=prompt.replace(phrase,'')
                prompt=prompt.replace('三个人','两个人').replace('三位人物','两位人物')
                prompt+='\n只出现两名参赛者。忽略三维示意中后方的旁观者，保留对应位置的室内背景。'
            prompt=prompt.format(**cfg)
            folder=temp/shot
            folder.mkdir()
            order=[]
            for n,k in enumerate(keys,1):
                original=(args.cast if k=='cast' and args.cast else args.base if k=='base' else BASE/'assets'/(k+'.png'))
                path=folder/(str(n).zfill(2)+'_'+k+original.suffix.lower())
                shutil.copyfile(original,path)
                order.append(f'图{n}　{path.name}　{CAPTION[k]}')
            if shot=='motion':
                shutil.copyfile(BASE/'assets/middle.png',folder/'check-middle.png')
                order.append('check-middle.png 供单独核对过渡。做视频时用同场景已确认的真人图替换两个模型姿势，先核对人物、机位和桌沿。')
            (folder/'prompt.txt').write_text(prompt+'\n',encoding='utf-8')
            (folder/'order.txt').write_text('\n'.join(order)+'\n\n'+CHECK+'\n',encoding='utf-8')
        if dest.exists():
            if any(dest.iterdir()):ap.error('输出目录刚被写入，停止以保护原文件。')
            for folder in temp.iterdir():
                if (dest/folder.name).exists():ap.error('输出目录被占用')
                folder.rename(dest/folder.name)
        else:
            temp.rename(dest)
    for shot in shots: print(str(dest/shot/'prompt.txt'))
if __name__=='__main__':
    prepare()
