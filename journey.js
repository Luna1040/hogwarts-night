// Separate waiting at the station from travelling on the train.
const rail=/列车|特快|火车|登车|上车|搭车|赶车|乘车|发车|站台|月台|国王十字|车站|霍格沃[茨兹]专列|隔墙|穿墙|快车/u;
const hall='国王十字车站',platform='九又四分之三站台',train='霍格沃茨特快列车',cabin='特快列车包厢',end='霍格莫德车站';
const railway=new Set([hall,platform,train,cabin,end]);
const preBoard=/准备|正要|将要|马上要|即将|还未|还没|等着|想要|打算|没有|没能|没敢|尚未|等待|正想|没法|别急着|快要|就要|要去|能否|怎么|如何|希望|计划|快去|就快|送.{0,6}$/u;
const onBoard=/(?:登上了?|上了|坐上了?|挤上了?|踏上了?|跳上了?|爬上了?|钻进了?)(?:那趟|那辆|这趟|一辆|这辆|深红色的?|红色的?)?(?:霍格沃[茨兹])?(?:特快)?(?:列车|火车|专列|特快|快车|车厢)|上车了|上车后|已经上车|登车后|登上车|上了车|进了车厢|在车厢里|车开了|列车开动|火车开动|列车缓缓驶出|列车启动|火车驶出|列车已经开|火车上|列车上|特快上|坐上车/gu;
const onPlatform=/(?:穿过|冲过)了?(?:那堵|那面|那道|第九和第十站台之间的)?(?:隔墙|墙壁|墙|栏杆|柱子|屏障)|过了墙|来到站台|站在月台|站在站台|站台上|(?:已|刚|到了|到达|来到|抵达|进入|站在|踏上).{0,5}(?:九又四分之三|9¾|9又3[/／]4)|看见.{0,8}(?:红色|猩红|蒸汽)(?:的)?(?:火车|列车|车头)/u;
const askWay=/找不到|怎么走|怎么进|在哪|去哪里|在哪里|怎么过|哪里找|如何穿过|怎么穿|还没穿过|隔墙前|还没进去|问路|迷路|请教|怎么去|想问|还在墙外/u;
const travelStop=/走出车站|离开车站|从车站出来|回到家|已经下车|出了车站|离开站台回家|到了学校|到学校了|故事跳到|几天后|第二天早上|次日清晨|圣诞节|学年末|回程|暑假开始/u;
function boarding(s){
    for(const m of s.matchAll(onBoard)){
        const pre=s.slice(0,m.index).split(/[，。！？；,\n]/u).at(-1);
        if(!preBoard.test(pre.slice(-12)))return true;
    }
    return false;
}
export function journey(lines,mask,frame,scan,time){
    if(time.era==='遗产'||frame.site&&!railway.has(frame.site.n)&&frame.arrived)return null;
    let place=null,since=0;
    for(let i=0;i<lines.length;i++){
        const s=lines[i],user=mask[i]!=='a';
        const target=scan(s).map(m=>m.item.n).filter(n=>railway.has(n)).at(-1);
        if(travelStop.test(s)){place=null;if(!target)continue;}
        if(/回忆起|谈起|说起|讲起|提到|回想起|还记得/u.test(s)||!place&&!target&&!rail.test(s))continue;
        const aboard=boarding(s),before=rail.test(s)&&preBoard.test(s)&&!aboard;
        let next=null;
        if(target===end&&!/开往|前往|离.{0,3}还有/u.test(s))next=end;
        else if(/(?:走进|进入|坐进|钻进|推开|找到|躲进|坐在|躲在|来到|进了|在).{0,12}(?:包厢|隔间|车厢里)/u.test(s)&&!before)next=cabin;
        else if(aboard)next=target===cabin?cabin:train;
        else if(onPlatform.test(s)&&!askWay.test(s)&&!/准备穿过|还没穿过|怎么才能|想要穿过/u.test(s))next=platform;
        else if((target===hall||askWay.test(s))&&!place)next=hall;
        else if(before&&!place&&target===train)next=hall;
        else if((before||/等车|等火车|送站|站台送行|还在站台|未上车|赶火车|等发车/u.test(s))&&(target===train||target===platform||place||/霍格沃[茨兹]/u.test(s)))next=place===hall?hall:platform;
        else if(target&&(!place||user&&!frame.asking))next=target;
        if(next&&next!==place){place=next;since=i;}
    }
    if(!place||frame.site&&!railway.has(frame.site.n)&&frame.since>=since)return null;
    if(place===frame.site?.n&&!/准备|上车|穿过|登车|上了车|包厢里|进了隔间|驶出|送行/u.test(lines.at(-1)||''))return null;
    const waiting=place===hall||place===platform;
    return {place,since,waiting};
}
