import {media} from './media.js'
import {isLevelPhotoData,isLevelPhotoRef} from './film-storage.js'
export const templates={
 "r0_0": {
  "name": "Озадаченный бабуин",
  "url": "https://memepedia.ru/ozadachennyj-babuin/"
 },
 "u109": {
  "name": "Парень схватился за голову",
  "url": "https://i.imgflip.com/6woq7y.jpg"
 },
 "u110": {
  "name": "Изумлённый боксёр",
  "url": "https://i.imgflip.com/5ni1a.jpg"
 },
 "r3_0": {
  "name": "Кошка с выпученными глазами",
  "url": "https://memepedia.ru/koshka-s-vypuchennymi-glazami/"
 },
 "u27": {
  "name": "Кот вглядывается в экран",
  "url": "https://i.imgflip.com/2hgfw.jpg"
 },
 "u22": {
  "name": "Два одноклассника на празднике",
  "url": "https://i.imgflip.com/4ykrm9.jpg"
 },
 "u47": {
  "name": "Бабушка за рулём",
  "url": "https://i.imgflip.com/gl91v.jpg"
 },
 "r7_0": {
  "name": "Панч с плюшевой обезьяной",
  "url": "https://memepedia.ru/obezyanka-panch/"
 },
 "r8_0": {
  "name": "Собака у вольера с тигром",
  "url": "https://memepedia.ru/vot-takaya-vot-xujnya-sobachka/"
 },
 "r10_0": {
  "name": "Окак",
  "url": "https://memepedia.ru/okak/"
 },
 "r11_1": {
  "name": "Чмоня",
  "url": "https://memepedia.ru/kotenok-chmonya/"
 },
 "r12_0": {
  "name": "Кот Степан",
  "url": "https://memepedia.ru/kot-stepan/"
 },
 "r14_0": {
  "name": "Испуганный пёс",
  "url": "https://memepedia.ru/ispugannaya-sobaka/"
 },
 "r15_0": {
  "name": "Грустный хомяк",
  "url": "https://memepedia.ru/grustnyj-xomyak-s-bolshimi-glazami/"
 },
 "r17_0": {
  "name": "Заплаканный котёнок",
  "url": "https://memepedia.ru/zaplakannyj-kot/"
 },
 "r19_0": {
  "name": "Мужчина в срубе",
  "url": "https://memepedia.ru/vy-kto-takie/"
 },
 "r21_0": {
  "name": "Ты чего наделал",
  "url": "https://memepedia.ru/ty-chevo-nadelal/"
 },
 "r23_0": {
  "name": "Котёнок схватился за голову",
  "url": "https://memepedia.ru/kotenok-xvataetsya-za-golovu-i-krichit/"
 },
 "r26_0": {
  "name": "Кот между двумя зеркалами",
  "url": "https://memepedia.ru/kot-uvidel-sebya-v-dvux-zerkalax-i-vorvalsya-v-memy/"
 },
 "r29_0": {
  "name": "Орангутаны за столом",
  "url": "https://memepedia.ru/obezyany-za-stolom/"
 },
 "r30_0": {
  "name": "Школьник в болоте",
  "url": "https://memepedia.ru/shkolnik-v-bolote/"
 },
 "r33_0": {
  "name": "Ломай меня полностью",
  "url": "https://memepedia.ru/lomaj-menya-polnostyu/"
 },
 "r34_0": {
  "name": "Совпадение",
  "url": "https://memepedia.ru/sovpadenie-ne-dumayu/"
 },
 "r40_0": {
  "name": "Дружко в очках",
  "url": "https://memepedia.ru/druzhko/"
 },
 "r57_0": {
  "name": "Большой Шлёпа",
  "url": "https://memepedia.ru/bolshoj-shlepa/"
 },
 "r71_0": {
  "name": "Парень считает на пальцах",
  "url": "https://memepedia.ru/finger-counting-man/"
 },
 "r72_0": {
  "name": "Виноватая ухмылка",
  "url": "https://memepedia.ru/kevin-dzhejms-uxmylyaetsya/"
 },
 "r74_2": {
  "name": "Охранник придерживает дверь",
  "url": "https://memepedia.ru/oxrannik-otkryvayushhij-dver/"
 },
 "r75_0": {
  "name": "Щеколда из чипсов",
  "url": "https://memepedia.ru/shhekolda-iz-chitos/"
 },
 "r78_0": {
  "name": "Впустите меня",
  "url": "https://memepedia.ru/vpusti-menya/"
 },
 "r79_0": {
  "name": "Сейчас всё объясню",
  "url": "https://memepedia.ru/okej-shha-vse-obyasnyu/"
 },
 "r80_0": {
  "name": "Мужик с песком",
  "url": "https://memepedia.ru/muzhik-s-peskom/"
 },
 "r81_1": {
  "name": "Вы напугали деда",
  "url": "https://memepedia.ru/vy-napugali-deda/"
 },
 "r83_0": {
  "name": "Дед в каске поверх шапки",
  "url": "https://memepedia.ru/ded-v-kaske-i-mexovoj-shapke/"
 },
 "r84_0": {
  "name": "Дед, смотри, собака сидит",
  "url": "https://memepedia.ru/ded-smotri-sobaka-sidit/"
 },
 "r86_2": {
  "name": "Мафиозник",
  "url": "https://memepedia.ru/mafioznik/"
 },
 "r87_0": {
  "name": "Котлетки с пюрешкой",
  "url": "https://memepedia.ru/kotletki-s-pyureshkoj/"
 },
 "r88_1": {
  "name": "Друг просит принять заказ",
  "url": "https://memepedia.ru/on-xochet-zakazat/"
 },
 "r91_0": {
  "name": "Кот ждёт сухой завтрак",
  "url": "https://memepedia.ru/brother-may-i-have-some-loops/"
 },
 "r93_1": {
  "name": "Хомяк на связи",
  "url": "https://memepedia.ru/xomyak-sledit/"
 },
 "r96_0": {
  "name": "Кот-блогер",
  "url": "https://memepedia.ru/dzhonni-ketsvill-kot-bloger/"
 },
 "i16": {
  "name": "Женщина кричит на кота",
  "url": "https://i.imgflip.com/345v97.jpg"
 },
 "i37": {
  "name": "Качок Доге и Чимс",
  "url": "https://i.imgflip.com/43a45p.png"
 },
 "i44": {
  "name": "Хитрая улыбка",
  "url": "https://i.imgflip.com/1h7in3.jpg"
 },
 "i58": {
  "name": "Брайан в школьном альбоме",
  "url": "https://i.imgflip.com/1bip.jpg"
 },
 "i74": {
  "name": "Бабушка за ноутбуком",
  "url": "https://i.imgflip.com/1bhw.jpg"
 },
 "i75": {
  "name": "За спиной на ринге",
  "url": "https://i.imgflip.com/3vfrmx.jpg"
 },
 "i77": {
  "name": "Эффект домино",
  "url": "https://i.imgflip.com/2oo7h0.jpg"
 },
 "i9": {
  "name": "Девочка на фоне пожара",
  "url": "https://i.imgflip.com/23ls.jpg"
 },
 "mdoge": {
  "name": "Доге",
  "url": "https://api.memegen.link/images/doge.jpg"
 },
 "mgrumpycat": {
  "name": "Сердитая кошка",
  "url": "https://api.memegen.link/images/grumpycat.jpg"
 },
 "mnoidea": {
  "name": "Пёс за компьютером",
  "url": "https://api.memegen.link/images/noidea.jpg"
 },
 "mseagull": {
  "name": "Чайка набрала воздуха",
  "url": "https://api.memegen.link/images/seagull.jpg"
 },
 "msuccess": {
  "name": "Малыш с кулачком",
  "url": "https://api.memegen.link/images/success.jpg"
 },
 "mtenguy": {
  "name": "Улыбающийся парень",
  "url": "https://api.memegen.link/images/tenguy.jpg"
 },
 "u8": {
  "name": "Довольный тюлень",
  "url": "https://i.imgflip.com/86vlk.jpg"
 },
 "u33": {
  "name": "Девушка с неловкой улыбкой",
  "url": "https://i.imgflip.com/8h0c8.jpg"
 },
 "u54": {
  "name": "Парень у доски",
  "url": "https://i.imgflip.com/of959.jpg"
 },
 "u55": {
  "name": "Одноклассники в коридоре",
  "url": "https://i.imgflip.com/2ndd7y.jpg"
 },
 "u71": {
  "name": "Сон на деньгах",
  "url": "https://i.imgflip.com/65w66.jpg"
 }
}
export const picture=id=>isLevelPhotoData(id)?id:isLevelPhotoRef(id)?undefined:Object.hasOwn(templates,id)?'./public/memes/'+id+'.jpg':media+'photos/'+id+'.jpg'
export const source=id=>isLevelPhotoData(id)||isLevelPhotoRef(id)?undefined:templates[id]?.url||'https://www.pexels.com/photo/'+id+'/'
