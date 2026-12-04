import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';

const source=resolve('build/hd2d/assets/v83/starting-grid-poses.webp');
const grid=JSON.parse(readFileSync(source.replace('.webp','.json'),'utf8'));
const candidate=process.argv.slice(2).map(file=>resolve(file));
if(candidate.length!==3)throw Error('Provide the load, lift and peg source sheets in order.');
const phases=['load','lift','peg'];
const contacts=[
 [[[518,553],[141,597]],[[110,554],[489,597]],[[520,557],[135,583]],[[105,557],[484,583]]],
 [[[492,574],[123,617]],[[107,575],[488,617]],[[494,555],[122,594]],[[101,555],[485,594]]],
 [[[502,552],[146,591]],[[117,552],[479,591]],[[509,540],[136,592]],[[112,540],[490,592]]]
];
// In final cel space. Preserve face, rear wheel, front fork and the wheel contacts supplied in the approved atlas.
const torso=[[128,218],[203,180],[243,183],[279,203],[321,204],[363,186],[411,187],[455,199],[473,245],[473,301],[464,322],[376,330],[337,300],[278,290],[217,289],[186,312],[134,322],[108,286]];
const leg=[[359,309],[402,286],[469,286],[489,306],[492,353],[483,401],[478,443],[484,484],[492,512],[496,591],[405,599],[403,491],[390,447],[376,412],[350,381],[337,349]];
const [w,h]=grid.cell;
const magick=args=>execFileSync('magick',args);
const work=mkdtempSync(join(tmpdir(),'mdvr-grid-cels-'));
const maskShape=(points,mirror)=>points.map(([x,y])=>[(mirror?w-x:x),y].join(',')).join(' ');

try{
 for(const [j,file] of candidate.entries()){
  const [fw,fh]=execFileSync('identify',['-format','%w %h',file],{encoding:'utf8'}).split(' ').map(value=>+value/2);
  const done=[];
  for(const [i,{frame,frontContact,rearContact}] of grid.frames.entries()){
   const original=join(work,'original.png'), aligned=join(work,'aligned.png'), mask=join(work,'mask.png');
   const cel=join(work,j+'-'+i+'.png');
   magick([source,'-crop',`${w}x${h}+${frame.x}+${frame.y}`,'+repage',original]);
   const [rear,front]=contacts[j][i];
   const fit=[...rear,...rearContact,...front,...frontContact].join(',');
   magick([file,'-crop',`${fw}x${fh}+${i%2*fw}+${Math.floor(i/2)*fh}`,'+repage','-alpha','on','-virtual-pixel','transparent',
    '-set','option:distort:viewport',`${w}x${h}+0+0`,'-distort','Affine',fit,'+repage',aligned]);
   const approach=['-size',`${w}x${h}`,'xc:black','-fill','white','-draw','polygon '+maskShape(torso,i%2)];
   if(j!==0)approach.push('-draw','polygon '+maskShape(leg,i%2));
   magick([...approach,'-blur','0x4','-colorspace','Gray',mask]);
   // A feathered alpha matte affects only the replacement artwork boundaries.
   // No temporal crossfade is used and every tire contact is copied from frame zero.
   magick(['(',original,'(',mask,'-negate','-alpha','copy',')','-compose','DstIn','-composite',')',
    '(',aligned,'(',mask,'-alpha','copy',')','-compose','DstIn','-composite',')',
    '-compose','Plus','-composite',cel]);
   done.push(cel);
  }
  const output=resolve('build/hd2d/assets/v104/grid-'+phases[j]+'.webp');
  magick(['(',done[0],done[1],'+append',')','(',done[2],done[3],'+append',')','-append',
   '-define','webp:lossless=true',output]);
 }
 writeFileSync('build/hd2d/assets/v104/grid-registration.json',JSON.stringify({
  source:'assets/v83/starting-grid-poses.json',cell:grid.cell,frames:grid.frames,
  phases,method:'Artist-directed alternate cel art, physical-contact registration, and authored replacement mattes'
 },null,2)+'\n');
}finally{rmSync(work,{recursive:true,force:true});}
