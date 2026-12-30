import {lexicon} from './scene.js?v=1.1.0';

const clan=/韦斯莱(?:全家|一家|家|兄弟|兄妹|双胞胎|孪生|太太|夫人|先生)|卫斯理家|韦家|红头发的一家|红发一家/u;
const handoff=/找谁|谁在|谁负责|请教|店主|老师|教授|问好|打招呼|走进|进了|上课|请问|想买|挑选|找老板|老板娘|伙计|掌柜|推门|来到|进入|借书|我要买/u;
const roles=new Map(Object.entries({
    '图书馆':['平斯夫人'],'禁书区':['平斯夫人'],'海格小屋':['海格'],'校医院':['庞弗雷夫人'],
    '管理员办公室':['费尔奇','格拉德温·月'],'三把扫帚酒吧':['罗丝默塔女士','希罗纳·瑞安'],
    '猪头酒吧':['阿不福思'],'变形课教室':['麦格','马蒂尔达·韦斯莱'],'魔咒课教室':['弗立维','亚伯拉罕·罗南'],
    '摩金夫人长袍专卖店':['摩金夫人'],'奥利凡德魔杖店':['加里克·奥利凡德'],
    '霍格莫德奥利凡德魔杖店':['','杰尔博德·奥利凡德'],'皮聘魔药店':['','帕里·皮聘'],
    '温室':['斯普劳特','米拉贝尔·加里克'],'一号温室':['斯普劳特','米拉贝尔·加里克'],'三号温室':['斯普劳特','米拉贝尔·加里克'],
    '魔药课教室':['','伊索·夏普'],'黑魔法防御术教室':['','黛娜·赫卡特']
}));
function localRole(site,time){
    if(!site)return;
    if(time.era==='遗产')return roles.get(site.n)?.[1];
    if(site.n==='三把扫帚酒吧'&&!time.era)return;
    return roles.get(site.n)?.[0];
}
export function castIndex(book,scanPlaces,scanItems){
    const list=book.people.map((p,i)=>({...p,uid:2000+i}));
    const byName=new Map(list.flatMap(p=>[p.n,...p.a].map(a=>[a,p])));
    const query=lexicon(list);
    const family=new Set(['金妮','罗恩','莫丽','亚瑟','弗雷德','乔治','珀西','比尔','查理'].map(n=>byName.get(n)));
    const facts=new Map(book.facts.map((o,i)=>[o.n,{...o,uid:4000+i}]));
    const pairs=book.links.map(([a,b,d])=>({a,b,d}));
    function named(line,time){
        // A book title, a card label or a shop named after a person need not imply a speaker.
        const s=line.replace(/《哈利[· ]?波特[^》]*》|哈利[· ]?波特(?:系列|原著|时代|世界|第[一二三四五六七1-7]部)/gu,' ');
        const labels=[...scanPlaces(s),...scanItems(s)];
        const hits=query(s).filter(m=>!labels.some(x=>x.at<=m.at&&x.at+x.word.length>=m.at+m.word.length&&x.word.length>m.word.length));
        const names=hits.map(m=>time.era==='遗产'&&/^奥利凡德(?:先生)?$/u.test(m.word)?byName.get('杰尔博德·奥利凡德'):m.item);
        const add=k=>names.push(byName.get(k));
        if(/(?:罗恩|荣恩|珀西|双胞胎|乔治|弗雷德|查理|比尔)(?:的|他)?(?:小妹|妹妹|亲妹妹)|韦斯莱(?:家)?的(?:女儿|小女儿)|韦斯莱兄妹/u.test(s))add('金妮');
        if(/金妮(?:的)?(?:六哥|最小的哥哥|小哥)|韦斯莱兄妹|韦斯莱家(?:最小的儿子|的小儿子)/u.test(s))add('罗恩');
        if(/韦斯莱(?:家的?)?(?:双胞胎|孪生)|(?:罗恩|金妮)的双胞胎哥哥/u.test(s)){add('弗雷德');add('乔治');}
        if(/(?:罗恩|金妮|珀西|双胞胎|乔治|弗雷德|查理|比尔)(?:的)?(?:母亲|妈妈|母亲大人)|韦斯莱夫妇/u.test(s))add('莫丽');
        if(/(?:罗恩|金妮|珀西|双胞胎|乔治|弗雷德|查理|比尔)(?:的)?(?:父亲|爸爸)|韦斯莱夫妇/u.test(s))add('亚瑟');
        if(/哈利的父母|波特夫妇/u.test(s)){add('詹姆');add('莉莉');}
        if(/哈利的教父/u.test(s))add('小天狼星');
        if(/赫敏和她的两个朋友|格兰芬多三人组|黄金三人组/u.test(s)){add('哈利');add('罗恩');add('赫敏');}
        return [...new Set(names)].filter(p=>p&&!time.period?.exclude.includes(p.era));
    }
    return ({history,time,site,frame,mask,quiet,ref,edits,add})=>{
        const text=history.at(-1)||'',cast=new Set();
        const push=p=>{if(p&&!time.period?.exclude.includes(p.era))cast.add(p);};
        const direct=named(text,time);
        for(const p of direct)push(p);
        const role=!quiet&&!ref&&handoff.test(text)&&localRole(site,time);
        const persona=role?byName.get(role):null;
        // Referents are short-lived. New surroundings do not summon the previous shop's staff.
        const start=Math.max(frame.since,history.length-6);
        const context=history.slice(start).join('\n');
        const continuation=!direct.length||/他|她|大家|家人|兄妹|兄弟|两人|他们|同伴|继续|一起|彼此|妹妹|哥哥|接着|妈妈|爸爸|母亲|父亲/u.test(text);
        if(continuation&&!quiet&&!ref){
            for(let i=history.length-2;i>=start&&cast.size<4;i--){
                const batch=named(history[i],time);
                for(const p of batch){
                    if(cast.size>=4)break;
                    push(p);
                }
                if(batch.length&&mask[i]!=='a')break;
            }
        }
        if(cast.size<4)push(persona);
        const focus=[...cast].slice(0,5);
        const has=n=>focus.includes(byName.get(n));
        const story=time.era!=='遗产';
        const related=story&&(focus.some(p=>family.has(p))||clan.test(text)||site?.n==='陋居'||(!direct.length&&clan.test(context)));
        function fact(n,order=1084){
            const f=facts.get(n);
            if(!f)throw Error('缺少资料 '+n);
            add(f.uid,'关系｜'+n,'【'+n+'】'+(edits['facts|'+n]||f.d),order);
        }
        if(related)fact('韦斯莱一家',1097);
        if(story&&(/德[思斯]礼一家|波特一家|哈利的(?:父母|表哥|姨妈|姨父)/u.test(text)||site?.n==='女贞路四号'||['佩妮','达力','弗农'].some(has)))fact('波特和德思礼两家');
        if(story&&(/马尔福(?:家|夫妇|一家)/u.test(text)||['卢修斯','纳西莎'].some(has)))fact('马尔福一家');
        for(const [i,p] of focus.entries()){
            const label=persona===p&&!direct.includes(p)?'相关人物':'人物';
            add(p.uid,label+'｜'+p.n,'【'+p.n+'】'+(edits['people|'+p.n]||p.d),1078-i);
        }
        const matched=pairs.filter(({a,b})=>has(a)&&has(b));
        if(matched.length){
            const lines=matched.map(({a,b,d})=>edits['links|'+a+'|'+b]||d);
            add(3000,'关系｜人物关系','【人物关系】'+lines.join(' '),1098);
        }
    };
}
