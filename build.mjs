import { execFileSync } from 'node:child_process'
import ffmpeg from '@ffmpeg-installer/ffmpeg'
import { readdirSync, mkdirSync, copyFileSync, readFileSync, writeFileSync, rmSync } from 'node:fs'
rmSync('dist', {recursive:true, force:true})
mkdirSync('dist')
for (const file of ['index.html','campus.png','dates.js','update.css']) copyFileSync(file,'dist/'+file)
function collect(folder, extensions, limit, prefix) {
  const dir = 'images/'+folder
  mkdirSync('dist/'+dir,{recursive:true})
  return readdirSync(dir,{withFileTypes:true})
    .filter(entry => entry.isFile() && !entry.name.startsWith('.') && extensions.test(entry.name))
    .map(entry=>entry.name).sort((a,b)=>a.localeCompare(b,'en',{numeric:true}))
    .slice(0,limit).map((name,i)=>{
      const target = dir+'/'+prefix+(i+1)+name.slice(name.lastIndexOf('.')).toLowerCase()
      copyFileSync(dir+'/'+name,'dist/'+target)
      return target
    })
}
const pictures = /\.(jpe?g|png|webp|avif)$/i
const assets = {about:collect('about-us',pictures,2,'photo'), media:collect('media',pictures,5,'photo'),video:collect('about-us',/\.(mp4|webm)$/i,1,'intro')[0]||''}
if (assets.video) {
  const input='dist/'+assets.video
  assets.video='images/about-us/introduction.mp4'
  execFileSync(ffmpeg.path, [
    '-hide_banner','-loglevel','error','-i',input,'-map','0:v:0','-map','0:a:0?',
    '-vf','scale=trunc(iw/2)*2:trunc(ih/2)*2','-c:v','libx264','-pix_fmt','yuv420p',
    '-preset','veryfast','-crf','21','-threads','3','-c:a','aac','-b:a','128k',
    '-movflags','+faststart','dist/'+assets.video
  ],{stdio:'inherit'})
  assets.poster='images/about-us/introduction.jpg'
  execFileSync(ffmpeg.path, [
    '-hide_banner','-loglevel','error','-ss','1','-i','dist/'+assets.video,
    '-frames:v','1','-q:v','2','dist/'+assets.poster
  ],{stdio:'inherit'})
  rmSync(input)
}
const js=readFileSync('site.js','utf8')
writeFileSync('dist/site.js',js.replace('/* uploaded media */ null',JSON.stringify(assets)))
