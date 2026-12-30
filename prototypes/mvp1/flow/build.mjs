import {readFileSync,writeFileSync} from 'node:fs'
const path=name=>new URL(name,import.meta.url)
const read=name=>readFileSync(path(name),'utf8')
writeFileSync(path('index.html'),read('template.html').replace('<script src="../stories.js"></script>',()=>'<script>'+read('../stories.js')+'</script>'))
