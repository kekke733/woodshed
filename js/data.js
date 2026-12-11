/* Woodshed exercise library and session forms */
(()=>{
const W = window.W = window.W || {};
const rep = (s, n) => Array(n).fill(s).join('|');
const EX = [
 // Rudiments
 {id:'ssr',cat:'rud',lv:1,bpm:90,name:'シングルストローク・ロール',en:'Single Stroke Roll',p:rep('R L R L',4),tip:'左右の音量と高さを揃えるのが最優先。スティックの高さを一定に保ち、リバウンドで自然に戻す。'},
 {id:'ss4',cat:'rud',lv:1,bpm:80,name:'シングルストローク・フォー',en:'Single Stroke Four',p:'R L R|>L - -|L R L|>R - -',tip:'3連の3打を素早く、4打目のアクセントへ流れ込むように。アクセントの手は大きく、他は低く。'},
 {id:'ss7',cat:'rud',lv:2,bpm:72,name:'シングルストローク・セブン',en:'Single Stroke Seven',p:'R L R|L R L|>R - -|- - -|L R L|R L R|>L - -|- - -',tip:'6打を均等に並べ、7打目をはっきりアクセント。2小節目はリードが左手に変わる。'},
 {id:'mbr',cat:'rud',lv:2,bpm:70,name:'マルチプルバウンス・ロール',en:'Multiple Bounce Roll (Buzz)',p:rep('zR zL',4),tip:'打面に押し付けすぎず、1打ごとに3〜5回の自然なバウンスを。左右の切れ目が聞こえない「ザー」という持続音を目指す。'},
 {id:'dsr',cat:'rud',lv:1,bpm:80,name:'ダブルストローク・オープンロール',en:'Double Stroke Open Roll',p:rep('R R L L',4),tip:'2打目が弱くなりがち。2打目を指で押し込み、1打目と同じ音量に揃える。'},
 {id:'r5',cat:'rud',lv:2,bpm:76,name:'ファイブストローク・ロール',en:'Five Stroke Roll',p:'R R L L|>R - - -|L L R R|>L - - -',tip:'ダブル2つは低い位置で、最後のアクセントだけ高く。ロールの粒とアクセントの対比をはっきり。'},
 {id:'r7',cat:'rud',lv:2,bpm:76,name:'セブンストローク・ロール',en:'Seven Stroke Roll',p:'L L R R|L L >R -|R R L L|R R >L -',tip:'左手リードから始まる。ダブル3つを均等に並べてアクセントで着地。'},
 {id:'r9',cat:'rud',lv:2,bpm:76,name:'ナインストローク・ロール',en:'Nine Stroke Roll',p:'R R L L|R R L L|>R - - -|- - - -|L L R R|L L R R|>L - - -|- - - -',tip:'ダブル4つ+アクセント。休符の間も手を準備位置に戻しておく。'},
 {id:'r6',cat:'rud',lv:2,bpm:70,name:'シックスストローク・ロール',en:'Six Stroke Roll',p:rep('>R L L R R >L',4),tip:'両端のアクセントはフルストローク、中のダブルは低い位置で。ジャズのソロやフィルでも頻出。'},
 {id:'pd1',cat:'rud',lv:1,bpm:80,name:'シングル・パラディドル',en:'Single Paradiddle',p:rep('>R L R R|>L R L L',2),tip:'アクセントはダウンストローク、次の打はアップストロークで。最後の2打(RR/LL)が詰まらないように。'},
 {id:'pd2',cat:'rud',lv:2,bpm:80,name:'ダブル・パラディドル',en:'Double Paradiddle',p:'>R L R|L R R|>L R L|R L L',tip:'3連で数えると6打で1サイクル。アクセント位置が拍頭に来ることを確認。'},
 {id:'pd3',cat:'rud',lv:2,bpm:76,name:'トリプル・パラディドル',en:'Triple Paradiddle',p:'>R L R L|R L R R|>L R L R|L R L L',tip:'16分で8打1サイクル。長いシングル部分でテンポが走らないように。'},
 {id:'pdd',cat:'rud',lv:2,bpm:80,name:'パラディドル・ディドル',en:'Paradiddle-Diddle',p:rep('>R L R|R L L',2),tip:'常に右手リード。ダブル2つ(RR LL)を滑らかに。手足に振り分けるとソロのネタになる。'},
 {id:'flm',cat:'rud',lv:1,bpm:70,name:'フラム',en:'Flam',p:'fR -|fL -|fR -|fL -',tip:'装飾音は低い位置(2〜3cm)、本音符は高い位置から同時に振り下ろす。「パラッ」ではなく1つの太い音に聞こえるように。'},
 {id:'fla',cat:'rud',lv:2,bpm:72,name:'フラム・アクセント',en:'Flam Accent',p:rep('fR L R|fL R L',2),tip:'3連の頭にフラム。フラムの後の手の高さ切り替え(ハイ→ロー)を素早く。'},
 {id:'flt',cat:'rud',lv:2,bpm:72,name:'フラム・タップ',en:'Flam Tap',p:rep('fR R fL L',4),tip:'フラムの本音符を打った手がそのままタップ。ダブルストロークの延長として考えると速くなる。'},
 {id:'flc',cat:'rud',lv:3,bpm:66,name:'フラマキュー',en:'Flamacue',p:'fR >L R L|fR - - -|fL >R L R|fL - - -',tip:'2打目のアクセントがポイント。フラムの直後に逆の手でアクセントを入れる切り替えを練習する。'},
 {id:'flp',cat:'rud',lv:3,bpm:66,name:'フラム・パラディドル',en:'Flam Paradiddle',p:rep('fR L R R|fL R L L',2),tip:'パラディドルの頭をフラムに。フラムの装飾音を出す手がちょうど直前のダブルの手になる。'},
 {id:'sat',cat:'rud',lv:2,bpm:76,name:'スイス・アーミー・トリプレット',en:'Swiss Army Triplet',p:rep('fR R L',4),tip:'フラムの装飾音と本音符が同じ右手リードで続く。手首を固めず、右手のダブル感覚で。'},
 {id:'pff',cat:'rud',lv:3,bpm:66,name:'パタフラフラ',en:'Pataflafla',p:rep('fR L R fL',4),tip:'1打目と4打目がフラム。中の2打は低く小さく。'},
 {id:'drg',cat:'rud',lv:2,bpm:70,name:'ドラッグ',en:'Drag (Ruff)',p:'dR -|dL -|dR -|dL -',tip:'装飾音2打は低い位置のダブルストローク。本音符にくっつけて「ズダッ」と1つの音に。'},
 {id:'sdt',cat:'rud',lv:2,bpm:72,name:'シングル・ドラッグ・タップ',en:'Single Drag Tap',p:rep('>dR L|>dL R',2),tip:'ドラッグ付きのアクセントと、逆の手のタップ。タップは低い位置で。'},
 {id:'rat',cat:'rud',lv:3,bpm:66,name:'シングル・ラタマキュー',en:'Single Ratamacue',p:'dR L R|>L - -|dL R L|>R - -',tip:'ドラッグ付きの3連からアクセントへ。ジャズの古典的なソロフレーズの素材。'},
 // Basics
 {id:'b8',cat:'basic',lv:1,bpm:100,name:'8分音符 オルタネイト',en:'8th Notes',p:rep('R L',4),tip:'クリックの音が自分の音で消える(ぴったり重なる)ところを狙う。テンポを落として音の粒を観察。'},
 {id:'b16',cat:'basic',lv:1,bpm:90,name:'16分音符 オルタネイト',en:'16th Notes',p:rep('R L R L',4),tip:'「1 e & a」と声に出して数えながら。裏拍(e, a)の左手が遅れないように。'},
 {id:'b3',cat:'basic',lv:1,bpm:90,name:'3連符',en:'Triplets',p:rep('R L R|L R L',2),tip:'リードの手が拍ごとに入れ替わる。左手が拍頭に来たときにもたつかないように。'},
 {id:'b6',cat:'basic',lv:2,bpm:80,name:'6連符',en:'Sextuplets',p:rep('R L R L R L',4),tip:'拍頭の右手を少しだけ意識。粒が流れないようにリラックス。'},
 {id:'bch',cat:'basic',lv:2,bpm:70,name:'チェンジアップ',en:'Subdivision Change-up',p:[rep('R L',4),rep('R L R|L R L',2),rep('R L R L',4),rep('R L R L R L',4)].join('|'),tip:'1小節ごとに8分→3連→16分→6連。切り替わりの瞬間にテンポが揺れないように。'},
 {id:'bacc',cat:'basic',lv:2,bpm:80,name:'アクセント移動（16分）',en:'Moving Accents',p:'>R L R L|R >L R L|R L >R L|R L R >L',tip:'アクセント以外は低い位置でタップ。ダウン→タップ→アップのストロークを意識すると手が上がりっぱなしにならない。'},
 {id:'b34',cat:'basic',lv:3,bpm:80,name:'3連の4つ割りアクセント',en:'4-over-3 Accents',p:'>R L R|L >R L|R L >R|L R L',tip:'3連符の上に4打ごとのアクセント。ポリリズムの感覚とソロのフレーズ作りに効く。'},
 {id:'bgh',cat:'basic',lv:2,bpm:80,name:'アクセントとゴースト',en:'Accents & Ghost Notes',p:rep('>R (L) (R) (L)|(R) (L) >R (L)',2),tip:'ゴーストは1〜2cmの高さから。アクセントとの音量差を大きくするほどグルーヴが立つ。'},
 {id:'bR',cat:'basic',lv:1,bpm:80,name:'片手強化（右）',en:'Right Hand Only',p:rep('R R R R',4),tip:'手首と指の連動を確認。疲れたら止めてOK。力みが抜ける速さで。'},
 {id:'bL',cat:'basic',lv:1,bpm:80,name:'片手強化（左）',en:'Left Hand Only',p:rep('L L L L',4),tip:'利き手と同じ音質を目指す。右手の動きを真似る。'},
 {id:'b8b',cat:'basic',lv:1,bpm:100,name:'8ビート',en:'Basic 8-Beat',p:'R@h+K R@h|R@h+L R@h|R@h+K R@h+K|R@h+L R@h',tip:'ハイハットの粒を揃えてから、キックとスネアを乗せる。2・4拍のスネアは大きく。'},
 {id:'b16b',cat:'basic',lv:2,bpm:90,name:'16ビート（片手）',en:'16-Beat (One Hand)',p:'R@h+K R@h R@h R@h|R@h+L R@h R@h R@h+K|R@h R@h+K R@h R@h|R@h+L R@h R@h R@h',tip:'右手1本で16分を刻む。拍頭を少し強く、裏を軽く。'},
 {id:'bhf',cat:'basic',lv:2,bpm:90,name:'手足コンビネーション',en:'Hand & Foot 16ths',p:'R L R K|L R L K|R L R K|L R L K',tip:'キックを手と同じ音量・タイミングで。どの音が拍頭に来るか常に意識する。'},
 // Jazz
 {id:'jr',cat:'jazz',lv:1,bpm:140,name:'ライドパターン',en:'Spang-a-lang Ride',p:'R@r|R@r+H - R@r|R@r|R@r+H - R@r',tip:'3連の3つ目(a)は短く軽く。ハイハットは2・4拍で足。クリックを2・4拍にするとジャズのノリがつかみやすい。'},
 {id:'jrf',cat:'jazz',lv:2,bpm:140,name:'フェザリング付きライド',en:'Ride with Feathering',p:'R@r+(K)|R@r+H+(K) - R@r|R@r+(K)|R@r+H+(K) - R@r',tip:'キックは聴こえるか聴こえないかの音量で4分を踏む(フェザリング)。ベースの音を支えるイメージ。'},
 {id:'jc1',cat:'jazz',lv:1,bpm:140,layer:'swing',name:'コンピング：「a」の左手',en:'Comping on the "a"',p:'- - L|- - L|- - L|- - L',tip:'ライドとハイハットは自動で鳴る。左手は3連の3つ目で、ライドの「a」と揃える。'},
 {id:'jc2',cat:'jazz',lv:2,bpm:140,layer:'swing',name:'コンピング：アンティシペーション',en:'Comping Anticipations',p:'- - -|- - L|- - -|- - >L',tip:'2拍目と4拍目の「a」で、次の拍を先取りする。ソロイストを後押しする典型的な入れ方。'},
 {id:'jc3',cat:'jazz',lv:2,bpm:132,layer:'swing',name:'コンピング：スネアとキックの会話',en:'Snare/Kick Comping',p:'- - L|- - -|- - K|- - -|L - -|- - K|- - -|L - >K',tip:'スネアとキックで会話するように。ライドのレガートを崩さないことが最優先。'},
 {id:'js1',cat:'jazz',lv:1,bpm:150,name:'スウィング8分のアクセント',en:'Swing 8ths Accents',p:rep('R - >L',4),tip:'裏(a)にアクセント。ジャズのフレーズはオフビートの強調が鍵。'},
 {id:'js2',cat:'jazz',lv:2,bpm:120,name:'3連のタム回し',en:'Triplets Around the Kit',p:'R L R|L@t R@t L@t|R@F L@F R@F|L@F >R@c+K -',tip:'スネア→ハイタム→フロアと移動して、4拍目でクラッシュ+キックに着地。'},
 {id:'js3',cat:'jazz',lv:2,bpm:110,name:'ハンド＆フット3連',en:'Hand-Hand-Foot Triplets',p:'R L K|R L K|R@t L@t K|R@F L@F K',tip:'手2つ+足1つの3連。キックが弱くならないよう、3つが同じ音量でうねるように。'},
 {id:'js4',cat:'jazz',lv:2,bpm:120,name:'2拍3連',en:'Quarter-Note Triplets',p:'>R L >R|L >R L|>R L >R|L >R L',tip:'アクセントだけ取り出すと2拍3連。慣れたらアクセントをタムに移してソロで使う。'},
 {id:'js5',cat:'jazz',lv:3,bpm:100,name:'シックスストローク・フィル',en:'Six-Stroke Fill',p:'>R L L R R >L@t|>R L L R R >L@F|>R L L R R >L@t|>R@c+K - - - - -',tip:'シックスストロークのアクセントをタムへ。最後はクラッシュで着地。'},
 {id:'js6',cat:'jazz',lv:3,bpm:100,name:'フラム3連のタム回し',en:'Flam Triplets Around',p:'fR L R|fL@t R@t L@t|fR@m L@m R@m|fL@F R@F L@F',tip:'フラム・アクセントをタムへ展開。フラムの厚みを保ったまま移動する。'},
 {id:'js7',cat:'jazz',lv:3,bpm:110,name:'ラタマキュー・フレーズ',en:'Ratamacue Phrase',p:'dR L R|>L - -|dL R L|>R@t - -',tip:'ドラッグからの3連でアクセントへ。2回目はアクセントをタムに。'},
 {id:'js8',cat:'jazz',lv:3,bpm:130,name:'4小節ソロ（トレード）',en:'Trading Fours',p:'R - >L|R - >L|R L R|>L@t - -|R@t L@t R@m|L@m R@F L@F|>R@F+K - -|- - L|dR L R|>L - -|dL R L|>R@t - -|>R L L|R R L|>R@F+K - -|>R@c+K - -',tip:'4バース用の4小節。クリック間引きを「4小節 / 4小節」にすると、無音の4小節で自分のタイムを保つ練習になる。'},
 // ---- Rudiments: completing the PAS 40 ----
 {id:'r3',cat:'rud',lv:2,bpm:72,name:'トリプルストローク・ロール',en:'Triple Stroke Roll',p:rep('R R R|L L L',2),tip:'1打目は手首、2・3打目は指で。3打の音量が揃うまでゆっくり。'},
 {id:'r10',cat:'rud',lv:2,bpm:76,name:'テンストローク・ロール',en:'Ten Stroke Roll',p:rep('R R L L|R R L L|>R - >L -|- - - -',2),tip:'ダブル4つの後に、左右1打ずつのアクセント。'},
 {id:'r11',cat:'rud',lv:2,bpm:76,name:'イレブンストローク・ロール',en:'Eleven Stroke Roll',p:'R R L L|R R L L|R R >L -|- - - -|L L R R|L L R R|L L >R -|- - - -',tip:'ダブル5つ+アクセント。ダブルの数を数え間違えないように声に出す。'},
 {id:'r13',cat:'rud',lv:2,bpm:76,name:'サーティーンストローク・ロール',en:'Thirteen Stroke Roll',p:'R R L L|R R L L|R R L L|>R - - -|L L R R|L L R R|L L R R|>L - - -',tip:'ダブル6つ+アクセント。長いロールの間、テンポが走らないように。'},
 {id:'r15',cat:'rud',lv:3,bpm:76,name:'フィフティーンストローク・ロール',en:'Fifteen Stroke Roll',p:'R R L L|R R L L|R R L L|R R >L -|L L R R|L L R R|L L R R|L L >R -',tip:'ダブル7つ+アクセント。'},
 {id:'r17',cat:'rud',lv:3,bpm:76,name:'セブンティーンストローク・ロール',en:'Seventeen Stroke Roll',p:'R R L L|R R L L|R R L L|R R L L|>R - - -|- - - -|- - - -|- - - -',tip:'ダブル8つ+アクセント。ロールの最後まで粒の大きさを保つ。'},
 {id:'sfm',cat:'rud',lv:3,bpm:66,name:'シングル・フラムド・ミル',en:'Single Flammed Mill',p:rep('fR R L R|fL L R L',2),tip:'フラムの直後に同じ手でもう1打。2打目が弱くならないように。'},
 {id:'fpd',cat:'rud',lv:3,bpm:66,name:'フラム・パラディドル・ディドル',en:'Flam Paradiddle-Diddle',p:'fR L R|R L L|fL R L|L R R',tip:'パラディドル・ディドルの頭をフラムに。'},
 {id:'ift',cat:'rud',lv:3,bpm:66,name:'インバーテッド・フラムタップ',en:'Inverted Flam Tap',p:rep('fR L fL R',4),tip:'フラムの本音符の後、逆の手でタップ。フラムの装飾音を出す手がそのまま次の本音符になる。'},
 {id:'fdr',cat:'rud',lv:3,bpm:66,name:'フラム・ドラッグ',en:'Flam Drag',p:rep('fR dL R|fL dR L',2),tip:'フラム→ドラッグ→タップの3連。装飾音の高さを常に低く保つ。'},
 {id:'ddt',cat:'rud',lv:3,bpm:66,name:'ダブル・ドラッグタップ',en:'Double Drag Tap',p:rep('dR dR >L|dL dL >R',2),tip:'ドラッグ2つの後のタップにアクセント。'},
 {id:'l25',cat:'rud',lv:2,bpm:72,name:'レッスン25',en:'Lesson 25',p:rep('dR L >R -|dL R >L -',2),tip:'ドラッグ→タップ→アクセント。古典的なマーチの定番。'},
 {id:'sdd',cat:'rud',lv:3,bpm:66,name:'シングル・ドラガディドル',en:'Single Dragadiddle',p:rep('>dR L R R|>dL R L L',2),tip:'パラディドルの頭をドラッグに。'},
 {id:'dp1',cat:'rud',lv:3,bpm:66,name:'ドラッグ・パラディドル #1',en:'Drag Paradiddle #1',p:'R - >dR L|R R - -|L - >dL R|L L - -',tip:'タップの後のドラッグにアクセント、そのままパラディドル。'},
 {id:'dp2',cat:'rud',lv:3,bpm:66,name:'ドラッグ・パラディドル #2',en:'Drag Paradiddle #2',p:'R - dR -|>dR L R R|L - dL -|>dL R L L',tip:'#1より1つ多いドラッグ。'},
 {id:'rat2',cat:'rud',lv:3,bpm:66,name:'ダブル・ラタマキュー',en:'Double Ratamacue',p:'- dR|dR L R|>L -|- -|- dL|dL R L|>R -|- -',tip:'ドラッグを2回続けてからラタマキュー。'},
 {id:'rat3',cat:'rud',lv:3,bpm:66,name:'トリプル・ラタマキュー',en:'Triple Ratamacue',p:'dR dR|dR L R|>L -|- -|dL dL|dL R L|>R -|- -',tip:'ドラッグ3回+ラタマキュー。'},
 // ---- Basics ----
 {id:'bperm',cat:'basic',lv:2,bpm:80,name:'スティッキング・パーミュテーション',en:'Sticking Permutations',p:'R L R L|R R L L|R L R R|L R L L|R L L R|L R R L|R R L R|L L R L',tip:'1拍ごとに手順が変わる。どの手順でも音量と間隔を揃える。慣れたら左右反転でも。'},
 {id:'b5g',cat:'basic',lv:3,bpm:80,name:'16分の5つ割りアクセント',en:'Groups of 5 in 16ths',gen:{sub:4,beats:20,group:5},tip:'16分音符を5つずつに区切ってアクセント。5小節で1周する。拍頭を見失わないように。'},
 {id:'b3g',cat:'basic',lv:2,bpm:80,name:'16分の3つ割りアクセント',en:'Groups of 3 in 16ths',gen:{sub:4,beats:12,group:3},tip:'3つ割りのアクセントは3小節で1周。ポップスでもジャズでも頻出。'},
 {id:'bcr',cat:'basic',lv:2,bpm:84,name:'クレッシェンド/デクレッシェンド',en:'Dynamics Swell',dyn:'swell',p:rep('R L R L',8),tip:'2小節かけてピアニシモからフォルテへ、また戻る。強弱が変わってもテンポは変えない。'},
 {id:'bmo',cat:'basic',lv:2,bpm:72,name:'片手3連（モーラー）',en:'Moeller Triplets',p:rep('>R R R|>L L L',2),tip:'アクセント→タップ→タップを鞭のような1つの動きで。腕・手首・指の順に力を伝える。'},
 {id:'bkk',cat:'basic',lv:2,bpm:90,name:'キックの独立',en:'Bass Drum Independence',p:'R+K L R L|R L R+K L|R L+K R L|R L R L+K|R+K L R L+K|R L R+K L|R+K L R L|R L+K R L+K',tip:'手は16分のシングルを崩さず、キックだけが動く。'},
 {id:'b4w',cat:'basic',lv:3,bpm:80,name:'4WAY コーディネーション',en:'4-Way Coordination',p:'R@r+K - L - |R@r+H - R@r+K -|R@r+K - L -|R@r+H - R@r+L -',tip:'右手ライド、左手スネア、右足キック、左足ハイハット。1つずつ足していく。'},
 {id:'blin',cat:'basic',lv:2,bpm:84,name:'リニア・フレーズ',en:'Linear Phrase',p:'R L K R|L K R L|K R L K|R L K K',tip:'どの音も同時に鳴らない「リニア」。手と足の音量を揃える。'},
 {id:'bgg',cat:'basic',lv:3,bpm:84,name:'ゴースト入り16ビート',en:'16-Beat with Ghosts',p:'R@h+K (L) R@h (L)|R@h+>L (L) R@h (L)+K|R@h+K (L) R@h+K (L)|R@h+>L (L) R@h (L)',tip:'ゴーストは聴こえるか聴こえないかの音量で。バックビートとの差がグルーヴになる。'},
 {id:'b68',cat:'basic',lv:2,bpm:60,meter:2,name:'6/8 グルーヴ',en:'6/8 Groove',p:'R@h+K R@h R@h|R@h+>L R@h R@h|R@h+K R@h R@h+K|R@h+>L R@h R@h',tip:'付点4分を1拍として2拍で数える。ハイハットの3連を流れるように。'},
 {id:'b34w',cat:'basic',lv:1,bpm:90,meter:3,name:'3/4 シングル',en:'3/4 Singles',p:rep('>R L R L|R L R L|R L R L',2),tip:'3拍子で1拍目にアクセント。ワルツの感覚を手に入れる。'},
 // ---- Jazz ----
 {id:'jw',cat:'jazz',lv:2,bpm:150,meter:3,name:'ジャズワルツ',en:'Jazz Waltz',p:'R@r+(K)|R@r+H - R@r|R@r+H|R@r+(K)|R@r+H - R@r|R@r+H+>L',tip:'3拍子のライド。ハイハットは2・3拍、2小節目の3拍目にスネアでアクセント。'},
 {id:'j2f',cat:'jazz',lv:1,bpm:120,name:'2フィール',en:'Two-Feel',p:'R@r+K|R@r+H - R@r|R@r+K|R@r+H - R@r',tip:'ベースが2分音符の「2フィール」。キックは1・3拍を軽く、曲のテーマ部分でよく使う。'},
 {id:'jbl',cat:'jazz',lv:1,bpm:60,name:'バラード・ライド',en:'Ballad Ride',p:'R@r+(K) - R@r|R@r+H - R@r|R@r+(K) - R@r|R@r+H - R@r',tip:'遅いテンポほど3連の位置が難しい。音と音の間を感じて。'},
 {id:'jup',cat:'jazz',lv:3,bpm:260,name:'アップテンポ・ライド',en:'Up-Tempo Ride',p:'R@r|R@r+H|R@r|R@r+H',tip:'速いテンポでは「a」を省いて4分で刻むのが基本。力を抜いて肩から腕を楽に。'},
 {id:'jbos',cat:'jazz',lv:2,bpm:130,name:'ボサノバ',en:'Bossa Nova',p:'R@h+K+x R@h|R@h R@h+x+K|R@h+K R@h|R@h+x R@h+K|R@h+K R@h|R@h+x R@h+K|R@h+K R@h+x|R@h R@h+K',tip:'右手は8分、左手はクロススティック(xs)、キックは「ドン・ドドン」。軽く、柔らかく。'},
 {id:'j68',cat:'jazz',lv:3,bpm:100,name:'6/8 アフロ（12/8 ベル）',en:'Afro 6/8 Bell',p:'R@b+K - R@b|- R@b R@b+H|- R@b+K -|R@b - R@b+H',tip:'ライドのベル(Bl)で12/8のベルパターン。アフロ・キューバンの基本。'},
 {id:'jcp',cat:'jazz',lv:2,bpm:132,layer:'swing',name:'コンピング・パーミュテーション',en:'Comping Permutations',p:[rep('L - -',4),rep('- L -',4),rep('- - L',4),rep('L - L',4),rep('- L L',4),rep('L L -',4),rep('L L L',4),rep('- - K',4)].join('|'),tip:'3連の「1・&・a」の組み合わせを1小節ずつ。ライドを一定に保ったまま左手だけを動かす、独立性の定番練習。'},
 {id:'jds',cat:'jazz',lv:3,bpm:110,name:'ダブルストローク3連',en:'Doubles in Triplets',p:'>R R L|L >R R|L L >R|R L L|>R@t R@t L@t|L@t >R@F R@F|L@F L@F >R@F|R@c+K - -',tip:'ダブルストロークを3連で並べるとアクセントがずれていく。ソロで「流れる」フレーズになる。'},
 {id:'js9',cat:'jazz',lv:3,bpm:120,name:'8小節ソロ',en:'Eight-Bar Solo',p:'R - >L|R - >L|R L R|>L@t - -|>R L L|R R L|>R@F+K - -|- - L|R L K|R L K|R@t L@t K|R@F L@F K|>R L >R|L >R L|>R@F+K - -|- - -|fR L R|fL@t R@t L@t|fR@m L@m R@m|fL@F R@F L@F|R L R|L@t R@t L@t|R@F L@F R@F|L@F >R@c+K -|dR L R|>L - -|dL R L|>R@t - -|>R L L|R R >L@F|>R@F+K - -|>R@c+K - -',tip:'8バース用。モチーフ→展開→着地の流れを意識して、最後の小節で次の人に渡す。'},
];

// Generated accent groupings
for(const e of EX) if(e.gen){
  const {sub,beats,group}=e.gen; const out=[]; let n=0;
  for(let b=0;b<beats;b++){ const s=[]; for(let j=0;j<sub;j++,n++) s.push((n%group===0?'>':'')+(n%2?'L':'R')); out.push(s.join(' ')); }
  e.p=out.join('|');
}


/* ---------- Drills: generated families with many variants ----------
 * Each drill has variants [{label, p}]; the player steps through them (‹ ›, random, auto-advance).
 */
const seqs=(n,al)=>{ let out=[[]]; for(let i=0;i<n;i++) out=out.flatMap(x=>al.map(a=>x.concat(a))); return out; };
const maxRun=s=>{ let m=1,r=1; for(let i=1;i<s.length;i++){ r=s[i]===s[i-1]?r+1:1; m=Math.max(m,r); } return m; };
const periodic=(s,p)=>s.every((x,i)=>x===s[i%p]);
const toBeats=(toks,sub)=>{ const b=[]; for(let i=0;i<toks.length;i+=sub) b.push(toks.slice(i,i+sub).join(' ')); return b.join('|'); };
const fill=(cell,total)=>{ const o=[]; while(o.length<total) o.push(...cell); return o.slice(0,total); };
const alt=n=>[...Array(n)].map((_,i)=>i%2?'L':'R');
const D=[];
const drill=(o)=>{ D.push(Object.assign({cat:'drill',lv:2},o)); };
// 1) 4-note stickings in 16ths: all 16
drill({id:'dr4',name:'4音スティッキング',en:'4-Note Stickings ×16',bpm:80,lv:1,tip:'R/L の4音の組み合わせ全16通り。どの手順でも音量と間隔をそろえる。左右反転と組み合わせると左手リードの練習にもなる。',
  variants:seqs(4,['R','L']).map(s=>({label:s.join(' '),p:toBeats(fill(s,16),4)}))});
// 2) 8-note stickings: no hand more than twice in a row, starting with R
drill({id:'dr8',name:'8音スティッキング',en:'8-Note Stickings ×20',bpm:76,
  tip:'2拍で1周する8音の手順（同じ手は2回まで）。パラディドル系やダブルの組み合わせが自然に出てくる。',
  variants:seqs(8,['R','L']).filter(s=>s[0]==='R'&&maxRun(s.concat(s))<=2&&!periodic(s,4)&&!periodic(s,2)).map(s=>({label:s.slice(0,4).join('')+' '+s.slice(4).join(''),p:toBeats(fill(s,16),4)}))});
// 3) triplet stickings: all 8 three-note cells, one per beat
drill({id:'dr3',name:'3連スティッキング',en:'Triplet Stickings ×8',bpm:84,lv:1,tip:'3連1拍分の手順全8通り。RRL や RLL などはジャズのフレーズの基本単位になる。',
  variants:seqs(3,['R','L']).map(s=>({label:s.join(' '),p:toBeats(fill(s,12),3)}))});
// 4) sextuplet stickings
drill({id:'dr6',name:'6連スティッキング',en:'Sextuplet Stickings',bpm:66,lv:3,tip:'6連1拍分の手順（同じ手は2回まで）。RLLRRL のようなシックスストローク系を含む。',
  variants:seqs(6,['R','L']).filter(s=>s[0]==='R'&&maxRun(s.concat(s))<=2&&!periodic(s,3)&&!periodic(s,2)).map(s=>({label:s.join(''),p:toBeats(fill(s,24),6)}))});
// 5) accents on 16th singles: every non-empty set of positions in the beat
const accSets=n=>[...Array((1<<n)-1)].map((_,m)=>m+1);
const maskLabel=(m,n)=>[...Array(n)].map((_,i)=>(m>>i)&1?'>':'·').join('');
drill({id:'dra16',name:'16分アクセント',en:'16th Accent Patterns ×15',bpm:84,lv:1,tip:'1拍の4つの16分のうち、どこにアクセントを置くかの全15通り。アクセント以外は低い位置から。',
  variants:accSets(4).map(m=>({label:maskLabel(m,4),p:toBeats(fill(alt(4).map((h,i)=>((m>>i)&1?'>':'')+h),16),4)}))});
drill({id:'dra3',name:'3連アクセント',en:'Triplet Accent Patterns ×7',bpm:84,lv:1,tip:'3連1拍のアクセント位置の全7通り。リードの手が拍ごとに入れ替わるので、左手のアクセントも鍛えられる。',
  variants:accSets(3).map(m=>({label:maskLabel(m,3),p:toBeats(alt(12).map((h,i)=>((m>>(i%3))&1?'>':'')+h),3)}))});
drill({id:'drad',name:'ダブルストロークのアクセント',en:'Accented Doubles ×15',bpm:76,tip:'RRLL の上でアクセントを動かす全15通り。ダブルの2打目にアクセントが来る形が特に難しい。',
  variants:accSets(4).map(m=>({label:maskLabel(m,4),p:toBeats(fill(['R','R','L','L'].map((h,i)=>((m>>i)&1?'>':'')+h),16),4)}))});
// 6) accent groupings across the beat
const grouping=(g,sub)=>{ let n=sub*4; while(n%g) n+=sub*4; return toBeats(alt(n).map((h,i)=>(i%g===0?'>':'')+h),sub); };
drill({id:'drgp',name:'アクセントのグルーピング',en:'Accent Groupings',bpm:80,lv:3,tip:'アクセントを一定の数ごとに置くと、拍とずれて回っていく。拍頭を見失わないようにクリックを聴き続ける。',
  variants:[[3,4,'16分 3つ割り'],[5,4,'16分 5つ割り'],[7,4,'16分 7つ割り'],[2,3,'3連 2つ割り'],[4,3,'3連 4つ割り'],[5,3,'3連 5つ割り'],[4,6,'6連 4つ割り']].map(([g,sub,l])=>({label:l,p:grouping(g,sub)}))});
// 7) flam placement on 16th singles
const flamAt=set=>toBeats(fill(alt(4).map((h,i)=>set.includes(i)?'f'+h:h),16),4);
drill({id:'drf',name:'フラムの位置',en:'Flam Placement ×10',bpm:70,tip:'シングルストロークの中にフラムを1つまたは2つ入れる。フラムの前後で手の高さを素早く切り替える。',
  variants:[[0],[1],[2],[3],[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]].map(set=>({label:[0,1,2,3].map(i=>set.includes(i)?'F':'·').join(''),p:flamAt(set)}))});
// 8) hands + kick, linear (no two sounds at once)
const linear=[];
for(const len of [3,4]) for(const m of seqs(len,[0,1])){ const k=m.filter(Boolean).length; if(!k||k>len/2) continue; if(m.some((x,i)=>x&&m[(i+1)%len])) continue; let h=0; linear.push(m.map(x=>x?'K':(h++%2?'L':'R'))); }
drill({id:'drl',name:'手足リニア',en:'Linear Hand & Foot',bpm:80,tip:'手とキックを1音ずつ交互に並べる。3音のものは3連、4音のものは16分で。どの音も同じ音量で。',
  variants:linear.map(s=>({label:s.join(' '),p:s.length===3?toBeats(fill(s,12),3):toBeats(fill(s,16),4)}))});
// 9) roll ladder: singles -> doubles -> triples on 16ths
drill({id:'drr',name:'ロールの組み合わせ',en:'Roll Combinations',bpm:72,tip:'シングル・ダブル・トリプルを1拍ずつ切り替える。切り替えの瞬間に音の粒が変わらないように。',
  variants:[['シングル→ダブル','R L R L|R R L L'],['ダブル→トリプル','R R L L|R R R L'],['シングル→トリプル','R L R L|R R R L'],['パラディドル→ダブル','R L R R|L L R R'],['トリプル（3連）','R R R|L L L']].map(([l,c])=>({label:l,p:Array(c.includes('|')&&c.split('|')[0].split(' ').length===3?2:2).fill(c).join('|')}))});
// 10) three dynamic levels: one accent per beat, the other notes tap or ghost (at least one ghost)
const dynCells=n=>{ const out=[]; for(let a=0;a<n;a++) for(const rest of seqs(n-1,['T','G'])){ if(!rest.includes('G')) continue; const c=[...rest]; c.splice(a,0,'A'); out.push(c); } return out; };
const dynTok=(lv,h)=>lv==='A'?'>'+h:lv==='G'?'('+h+')':h;
const dynLabel=c=>c.map(x=>({A:'強',T:'中',G:'弱'})[x]).join('・');
drill({id:'drdy16',name:'強弱3段階（16分）',en:'Accent / Tap / Ghost in 16ths ×28',bpm:72,lv:2,
  tip:'強＝アクセント（高い位置から）、中＝タップ（低め）、弱＝ゴースト（1〜2cm）。3つの高さを手が覚えるまでゆっくり。音量差がはっきり聴き分けられるのが目標。',
  variants:dynCells(4).map(c=>({label:dynLabel(c),p:toBeats(alt(16).map((h,i)=>dynTok(c[i%4],h)),4)}))});
drill({id:'drdy3',name:'強弱3段階（3連）',en:'Accent / Tap / Ghost in Triplets ×9',bpm:76,lv:2,
  tip:'3連でアクセント・タップ・ゴーストを組み合わせる。リードの手が拍ごとに入れ替わるので、左右どちらの手でも3段階を出せるように。ジャズのコンピングやシャッフルの基礎になる。',
  variants:dynCells(3).map(c=>({label:dynLabel(c),p:toBeats(alt(12).map((h,i)=>dynTok(c[i%3],h)),3)}))});
// 11) quintuplet / septuplet stickings: same cell each beat, or mirrored every other beat
const flip=c=>c.map(h=>h==='R'?'L':'R');
const oddSticking=n=>{ const out=[];
  for(const c of seqs(n,['R','L'])){ if(c[0]!=='R'||maxRun(c)>2) continue;
    if(maxRun(c.concat(c))<=2) out.push({label:c.join('')+'（毎拍同じ）',p:toBeats(fill(c.map((h,i)=>(i===0?'>':'')+h),n*4),n)});
    const m=flip(c); if(maxRun(c.concat(m,c))<=2) out.push({label:c.join('')+' → '+m.join('')+'（交互）',p:toBeats([...c,...m,...c,...m].map((h,i)=>(i%n===0?'>':'')+h),n)});
  }
  const dbl=v=>{ const c=v.label.split(/[ （]/)[0]; let k=0; for(let i=1;i<c.length;i++) if(c[i]===c[i-1]) k++; return k; };
  return out.sort((a,b)=>dbl(a)-dbl(b)); };
drill({id:'dr5',name:'5連スティッキング',en:'Quintuplet Stickings',bpm:60,lv:3,
  tip:'1拍に5つ。最初は「タ・カ・タ・キ・タ」と声に出して数え、拍頭のアクセントで5つが均等に収まっているか確かめる。「交互」は拍ごとにリードの手が入れ替わる。',
  variants:oddSticking(5)});
drill({id:'dr7',name:'7連スティッキング',en:'Septuplet Stickings',bpm:52,lv:3,
  tip:'1拍に7つ。かなり細かいので、テンポを落として拍頭のアクセントだけを頼りに均等に並べる。ソロで使うと独特の「なめらかに崩れた」感じが出る。',
  variants:oddSticking(7)});
EX.push(...D);

/* ---------- Sections for the library list ---------- */
const GROUPS = {
  rud:[['ロール','ssr ss4 ss7 mbr r3 dsr r5 r6 r7 r9 r10 r11 r13 r15 r17'],['ディドル','pd1 pd2 pd3 pdd'],['フラム','flm fla flt flc flp sfm fpd pff sat ift fdr'],['ドラッグ','drg sdt ddt l25 sdd dp1 dp2 rat rat2 rat3']],
  basic:[['ストローク','b8 b16 b3 b6 bch bR bL bmo'],['アクセント・強弱','bacc b34 bgh bcr b5g b3g'],['手順','bperm'],['手足・グルーヴ','b8b b16b bhf bkk b4w blin bgg b68 b34w']],
  drill:[['スティッキング','dr4 dr8 dr3 dr6 dr5 dr7'],['アクセント・強弱','dra16 dra3 drad drgp drdy16 drdy3'],['装飾音・ロール','drf drr'],['手足','drl']],
  jazz:[['ライド・グルーヴ','jr jrf jw j2f jbl jup jbos j68'],['コンピング','jc1 jc2 jc3 jcp'],['ソロ','js1 js2 js3 js4 js5 js6 js7 js8 js9 jds']],
};
for(const [cat,list] of Object.entries(GROUPS)) for(const [g,ids] of list) for(const id of ids.split(' ')){ const e=EX.find(x=>x.id===id); if(e) e.grp=g; }
W.GROUP_ORDER = Object.fromEntries(Object.entries(GROUPS).map(([c,l])=>[c,l.map(x=>x[0])]));
W.EX = EX;
W.CATS = {rud:'Rudiment · ルーディメンツ', basic:'Fundamentals · 基礎練', drill:'Drill · ドリル', jazz:'Jazz · ジャズ', my:'My Pattern · マイパターン'};

/* ---- Session forms (chord changes; one bar per entry, two chords split the bar) ---- */
const A1=['Bb6 G7','Cm7 F7','Dm7 G7','Cm7 F7','Fm7 Bb7','Eb7 Edim7','Dm7 G7','Cm7 F7'];
const A2=['Bb6 G7','Cm7 F7','Dm7 G7','Cm7 F7','Fm7 Bb7','Eb7 Edim7','Cm7 F7','Bb6'];
const L32={0:'A',8:'A',16:'B',24:'A'};
W.FORMS = {
  fblues:{group:'blues',name:'F ブルース（Straight, No Chaser / Now\'s the Time 型）',bpm:160,bars:['F7','Bb7','F7','Cm7 F7','Bb7','Bdim7','F7','Am7b5 D7','Gm7','C7','F7 D7','Gm7 C7'],sections:'12小節'},
  bbblues:{group:'blues',name:'B♭ ブルース（Tenor Madness / Sonnymoon for Two 型）',bpm:160,bars:['Bb7','Eb7','Bb7','Fm7 Bb7','Eb7','Edim7','Bb7','Dm7b5 G7','Cm7','F7','Bb7 G7','Cm7 F7'],sections:'12小節'},
  cmblues:{group:'blues',name:'C マイナー・ブルース（Mr. P.C. 型）',bpm:170,bars:['Cm7','Fm7','Cm7','Gm7b5 C7','Fm7','Fm7','Cm7','Cm7','Ab7','G7','Cm7 Ab7','Dm7b5 G7'],sections:'12小節'},
  birdblues:{group:'blues',name:'バード・ブルース（F）',bpm:180,bars:['Fmaj7','Em7b5 A7','Dm7 G7','Cm7 F7','Bb7','Bbm7 Eb7','Am7','Abm7 Db7','Gm7','C7','Fmaj7 D7','Gm7 C7'],sections:'12小節'},
  cblues:{group:'blues',name:'C ブルース（C Jam Blues 型）',bpm:160,bars:['C7','F7','C7','Gm7 C7','F7','F#dim7','C7','Em7b5 A7','Dm7','G7','C7 A7','Dm7 G7'],sections:'12小節'},
  ebblues:{group:'blues',name:'E♭ ブルース（Sandu 型）',bpm:150,bars:['Eb7','Ab7','Eb7','Bbm7 Eb7','Ab7','Adim7','Eb7','Gm7b5 C7','Fm7','Bb7','Eb7 C7','Fm7 Bb7'],sections:'12小節'},
  gblues:{group:'blues',name:'G ブルース',bpm:160,bars:['G7','C7','G7','Dm7 G7','C7','C#dim7','G7','Bm7b5 E7','Am7','D7','G7 E7','Am7 D7'],sections:'12小節'},
  fmblues:{group:'blues',name:'F マイナー・ブルース',bpm:160,bars:['Fm7','Bbm7','Fm7','Cm7b5 F7','Bbm7','Bbm7','Fm7','Fm7','Db7','C7','Fm7 Db7','Gm7b5 C7'],sections:'12小節'},
  equinox:{group:'blues',name:'C♯ マイナー・ブルース（Equinox 型）',bpm:150,bars:['C#m7','C#m7','C#m7','C#m7','F#m7','F#m7','C#m7','C#m7','A7','G#7','C#m7','C#m7'],sections:'12小節'},
  rhythm:{group:'blues',name:'リズム・チェンジ（Oleo / Anthropology / Rhythm-a-ning 型）',bpm:200,bars:[...A1,...A2,'D7','D7','G7','G7','C7','C7','F7','F7',...A2],sections:'AABA 32小節',labels:L32},
  woodshed:{group:'std',name:'Woodshed Blues（オリジナル・テーマ付き）',bpm:150,bars:['F7','Bb7','F7','Cm7 F7','Bb7','Bdim7','F7','Am7b5 D7','Gm7','C7','F7 D7','Gm7 C7'],sections:'12小節',melody:[[0.5,0.5,65],[1,0.5,68],[1.5,0.5,69],[2,1,72],[3.5,0.5,75],[4,1.5,74],[6,0.5,72],[6.5,1,70],[8.5,0.5,65],[9,0.5,68],[9.5,0.5,69],[10,1,72],[11.5,0.5,75],[12,1,72],[13.5,0.5,70],[14,0.5,69],[14.5,1,67],[16.5,0.5,70],[17,0.5,73],[17.5,0.5,74],[18,1,77],[19.5,0.5,80],[20,1.5,77],[22,0.5,74],[22.5,1,71],[24.5,0.5,65],[25,0.5,68],[25.5,0.5,69],[26,1.5,72],[28,1,72],[29,0.5,69],[29.5,0.5,66],[30,2,69],[32.5,0.5,70],[33,0.5,69],[33.5,0.5,67],[34,1,65],[35.5,0.5,70],[36,1,72],[37,0.5,70],[37.5,0.5,67],[38,1.5,64],[40,1.5,65],[42,0.5,66],[42.5,1,69],[44.5,0.5,67],[45,0.5,70],[45.5,0.5,72],[46.5,1,76]]},
  autumn:{group:'std',name:'Autumn Leaves',bpm:150,bars:['Cm7','F7','Bbmaj7','Ebmaj7','Am7b5','D7','Gm6','Gm6','Cm7','F7','Bbmaj7','Ebmaj7','Am7b5','D7','Gm6','Gm6','Am7b5','D7','Gm6','Gm6','Cm7','F7','Bbmaj7','Ebmaj7','Am7b5','D7','Gm7 C7','Fm7 Bb7','Ebmaj7','Am7b5 D7','Gm6','Gm6'],sections:'AABC 32小節',labels:{0:'A',8:'A',16:'B',24:'C'}},
  attya:{group:'std',name:'All the Things You Are',bpm:170,bars:['Fm7','Bbm7','Eb7','Abmaj7','Dbmaj7','Dm7 G7','Cmaj7','Cmaj7','Cm7','Fm7','Bb7','Ebmaj7','Abmaj7','Am7b5 D7','Gmaj7','Gmaj7','Am7','D7','Gmaj7','Gmaj7','F#m7b5','B7','Emaj7','C7','Fm7','Bbm7','Eb7','Abmaj7','Dbmaj7','Dbm7 Gb7','Cm7','Bdim7','Bbm7','Eb7','Abmaj7','Gm7b5 C7'],sections:'AABA 36小節',labels:{0:'A',8:'A',16:'B',24:'A'}},
  flyme:{group:'std',name:'Fly Me to the Moon',bpm:140,bars:['Am7','Dm7','G7','Cmaj7','Fmaj7','Bm7b5','E7','Am7 A7','Dm7','G7','Cmaj7','Am7','Dm7','G7','Cmaj7','Bm7b5 E7','Am7','Dm7','G7','Cmaj7','Fmaj7','Bm7b5','E7','Am7 A7','Dm7','G7','Em7 A7','Dm7','G7','Cmaj7','Cmaj7','Bm7b5 E7'],sections:'AB 32小節',labels:{0:'A',16:'B'}},
  atrain:{group:'std',name:'Take the "A" Train',bpm:180,bars:['Cmaj7','Cmaj7','D7','D7','Dm7','G7','Cmaj7','Dm7 G7','Cmaj7','Cmaj7','D7','D7','Dm7','G7','Cmaj7','Cmaj7','Fmaj7','Fmaj7','Fmaj7','Fmaj7','D7','D7','Dm7','G7','Cmaj7','Cmaj7','D7','D7','Dm7','G7','Cmaj7','Dm7 G7'],sections:'AABA 32小節',labels:L32},
  satin:{group:'std',name:'Satin Doll',bpm:130,bars:['Dm7 G7','Dm7 G7','Em7 A7','Em7 A7','Am7 D7','Abm7 Db7','Cmaj7','Cmaj7','Dm7 G7','Dm7 G7','Em7 A7','Em7 A7','Am7 D7','Abm7 Db7','Cmaj7','Cmaj7','Gm7 C7','Gm7 C7','Fmaj7','Fmaj7','Am7 D7','Am7 D7','Dm7','G7','Dm7 G7','Dm7 G7','Em7 A7','Em7 A7','Am7 D7','Abm7 Db7','Cmaj7','Dm7 G7'],sections:'AABA 32小節',labels:L32},
  another:{group:'std',name:'There Will Never Be Another You',bpm:170,bars:['Ebmaj7','Ebmaj7','Dm7b5','G7','Cm7','Cm7','Bbm7','Eb7','Abmaj7','Db7','Ebmaj7','Cm7','F7','F7','Fm7','Bb7','Ebmaj7','Ebmaj7','Dm7b5','G7','Cm7','Cm7','Bbm7','Eb7','Abmaj7','Db7','Ebmaj7','Cm7','Fm7','Bb7','Ebmaj7','Fm7 Bb7'],sections:'AB 32小節',labels:{0:'A',16:'B'}},
  stella:{group:'std',name:'Stella by Starlight',bpm:140,bars:['Em7b5','A7','Cm7','F7','Fm7','Bb7','Ebmaj7','Ab7','Bbmaj7','Em7b5 A7','Dm7','Bbm7 Eb7','Fmaj7','Em7b5 A7','Am7b5','D7','G7','G7','Cm7','Cm7','Ab7','Ab7','Bbmaj7','Bbmaj7','Em7b5','A7','Dm7b5','G7','Cm7b5','F7','Bbmaj7','Bbmaj7'],sections:'32小節',labels:{0:'A',8:'B',16:'C',24:'D'}},
  justfriends:{group:'std',name:'Just Friends',bpm:180,bars:['Cmaj7','Cmaj7','Cm7','F7','Gmaj7','Gmaj7','Bbm7','Eb7','Am7','D7','Bm7','E7','A7','A7','Am7','D7','Cmaj7','Cmaj7','Cm7','F7','Gmaj7','Gmaj7','Bbm7','Eb7','Am7','D7','Bm7','E7','Am7','D7','Gmaj7','Am7 D7'],sections:'AB 32小節',labels:{0:'A',16:'B'}},
  missjones:{group:'std',name:'Have You Met Miss Jones?',bpm:170,bars:['Fmaj7','F#dim7','Gm7','C7','Am7','Dm7','Gm7','C7','Fmaj7','F#dim7','Gm7','C7','Am7','Dm7','Gm7 C7','Cm7 F7','Bbmaj7','Abm7 Db7','Gbmaj7','Em7 A7','Dmaj7','Abm7 Db7','Gbmaj7','Gm7 C7','Fmaj7','F#dim7','Gm7','C7','Am7 D7','Gm7 C7','Fmaj7','Gm7 C7'],sections:'AABA 32小節',labels:L32},
  sgb:{group:'std',name:'Sweet Georgia Brown',bpm:220,bars:['D7','D7','G7','G7','C7','C7','F6','F6','D7','D7','G7','G7','Am7','E7','Am7','E7','D7','D7','G7','G7','C7','C7','F6','F6','F7','Bb6','Bdim7','F6 D7','Gm7','C7','F6','Gm7 C7'],sections:'32小節',labels:{0:'A',16:'A',24:'C'}},
  allofme:{group:'std',name:'All of Me',bpm:160,bars:['Cmaj7','Cmaj7','E7','E7','A7','A7','Dm7','Dm7','E7','E7','Am7','Am7','D7','D7','Dm7','G7','Cmaj7','Cmaj7','E7','E7','A7','A7','Dm7','Dm7','F6','Fm6','Em7','A7','Dm7','G7','C6','Dm7 G7'],sections:'AB 32小節',labels:{0:'A',16:'B'}},
  tunisia:{group:'std',name:'A Night in Tunisia',bpm:180,bars:['Eb7','Dm6','Eb7','Dm6','Eb7','Dm6','Em7b5 A7','Dm6','Eb7','Dm6','Eb7','Dm6','Eb7','Dm6','Em7b5 A7','Dm6','Am7b5','D7','Gm6','Gm6','Gm7b5','C7','Fmaj7','Em7b5 A7','Eb7','Dm6','Eb7','Dm6','Eb7','Dm6','Em7b5 A7','Dm6'],sections:'AABA 32小節',labels:{0:'A',8:'A',16:'B',24:'A'}},
  caravan:{group:'std',name:'Caravan',bpm:220,bars:[...Array(12).fill('C7'),'Fm6','Fm6','Fm6','Fm6',...Array(12).fill('C7'),'Fm6','Fm6','Fm6','Fm6','F7','F7','F7','F7','Bb7','Bb7','Bb7','Bb7','Eb7','Eb7','Eb7','Eb7','Ab6','Ab6','G7','G7',...Array(12).fill('C7'),'Fm6','Fm6','Fm6','Fm6'],sections:'AABA 64小節',labels:{0:'A',16:'A',32:'B',48:'A'}},
  perdido:{group:'std',name:'Perdido',bpm:170,bars:['Cm7 F7','Cm7 F7','Bb6','Bb6','Cm7 F7','Cm7 F7','Bb6','Bb6','Cm7 F7','Cm7 F7','Bb6','Bb6','Cm7 F7','Cm7 F7','Bb6','Bb6','D7','D7','G7','G7','C7','C7','F7','F7','Cm7 F7','Cm7 F7','Bb6','Bb6','Cm7 F7','Cm7 F7','Bb6','Bb6'],sections:'AABA 32小節',labels:{0:'A',8:'A',16:'B',24:'A'}},
  cantaloupe:{group:'std',name:'Cantaloupe Island',bpm:115,bars:['Fm7','Fm7','Fm7','Fm7','Db7','Db7','Db7','Db7','Dm7','Dm7','Dm7','Dm7','Fm7','Fm7','Fm7','Fm7'],sections:'16小節'},
  watermelon:{group:'std',name:'Watermelon Man',bpm:130,bars:['F7','F7','F7','F7','Bb7','Bb7','F7','F7','C7','Bb7','C7','Bb7','C7','Bb7','F7','F7'],sections:'16小節'},
  summertime:{group:'std',name:'Summertime',bpm:120,bars:['Am6','E7','Am6','Am6','Dm7','Dm7','Bm7b5','E7','Am6','E7','Am6','Am7 D7','Cmaj7 Am7','Dm7 E7','Am6','Bm7b5 E7'],sections:'16小節'},
  bluebossa:{group:'std',name:'Blue Bossa',bpm:150,bars:['Cm7','Cm7','Fm7','Fm7','Dm7b5','G7','Cm7','Cm7','Ebm7','Ab7','Dbmaj7','Dbmaj7','Dm7b5','G7','Cm7','Dm7b5 G7'],sections:'16小節'},
  solar:{group:'std',name:'Solar',bpm:170,bars:['Cm6','Cm6','Gm7','C7','Fmaj7','Fmaj7','Fm7','Bb7','Ebmaj7','Ebm7 Ab7','Dbmaj7','Dm7b5 G7'],sections:'12小節'},
  tuneup:{group:'std',name:'Tune Up',bpm:200,bars:['Em7','A7','Dmaj7','Dmaj7','Dm7','G7','Cmaj7','Cmaj7','Cm7','F7','Bbmaj7','Ebmaj7','Em7','F7','Em7','A7'],sections:'16小節'},
  ladybird:{group:'std',name:'Lady Bird',bpm:180,bars:['Cmaj7','Cmaj7','Fm7','Bb7','Cmaj7','Cmaj7','Bbm7','Eb7','Abmaj7','Abmaj7','Am7','D7','Dm7','G7','Cmaj7 Ebmaj7','Abmaj7 Dbmaj7'],sections:'16小節'},
  giant:{group:'std',name:'Giant Steps',bpm:200,bars:['Bmaj7 D7','Gmaj7 Bb7','Ebmaj7','Am7 D7','Gmaj7 Bb7','Ebmaj7 F#7','Bmaj7','Fm7 Bb7','Ebmaj7','Am7 D7','Gmaj7','C#m7 F#7','Bmaj7','Fm7 Bb7','Ebmaj7','C#m7 F#7'],sections:'16小節'},
  modal:{group:'std',name:'モーダル（So What / Impressions 型）',bpm:200,bars:[...Array(16).fill('Dm7'),...Array(8).fill('Ebm7'),...Array(8).fill('Dm7')],sections:'AABA 32小節',labels:L32},
  aaba:{group:'std',name:'Ⅱ-Ⅴ 練習曲（C）',bpm:160,bars:['Cmaj7','Am7','Dm7','G7','Em7','A7','Dm7 G7','Cmaj7','Cmaj7','Am7','Dm7','G7','Em7','A7','Dm7 G7','Cmaj7','Gm7','C7','Fmaj7','Fmaj7','Am7','D7','Dm7','G7','Cmaj7','Am7','Dm7','G7','Em7 A7','Dm7 G7','Cmaj7','Dm7 G7'],sections:'AABA 32小節',labels:L32},
};
W.FORM_GROUPS = {blues:'ブルース・リズムチェンジ', std:'スタンダード', my:'マイ・コード進行'};
})();
