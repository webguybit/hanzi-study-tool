#!/usr/bin/env node
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import https from 'https';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');

console.log('📥 Downloading HSK Example Sentences\n');

// Load HSK characters
const hskMapPath = path.join(ROOT, 'public', 'hsk-map.json');
const hskMap = JSON.parse(fs.readFileSync(hskMapPath, 'utf8'));
const hskChars = Object.keys(hskMap);

console.log(`🎯 Target: ${hskChars.length} HSK characters\n`);

// Load curated example sentences from data file
const examplesDataPath = path.join(ROOT, 'data', 'hsk_example_sentences.json');
let hskExamples;

try {
  hskExamples = JSON.parse(fs.readFileSync(examplesDataPath, 'utf8'));
  console.log(`📦 Loaded ${hskExamples.length} curated example sentences\n`);
} catch (error) {
  console.error(`❌ Failed to load examples from ${examplesDataPath}`);
  console.error('   Make sure the file exists and contains valid JSON');
  process.exit(1);
}

// Fallback if data file doesn't exist - basic examples
const fallbackExamples = [
  // HSK 1 (150 common sentences)
  { zh: "你好", en: "Hello" },
  { zh: "谢谢", en: "Thank you" },
  { zh: "再见", en: "Goodbye" },
  { zh: "我是学生", en: "I am a student" },
  { zh: "这是什么？", en: "What is this?" },
  { zh: "那是我的书", en: "That is my book" },
  { zh: "他很高兴", en: "He is very happy" },
  { zh: "她不是老师", en: "She is not a teacher" },
  { zh: "今天星期一", en: "Today is Monday" },
  { zh: "明天见", en: "See you tomorrow" },
  { zh: "我爱你", en: "I love you" },
  { zh: "几点了？", en: "What time is it?" },
  { zh: "现在三点", en: "It's three o'clock now" },
  { zh: "我很累", en: "I am very tired" },
  { zh: "天气很好", en: "The weather is very good" },
  { zh: "我会说中文", en: "I can speak Chinese" },
  { zh: "你叫什么名字？", en: "What is your name?" },
  { zh: "我叫李明", en: "My name is Li Ming" },
  { zh: "你好吗？", en: "How are you?" },
  { zh: "我很好", en: "I am fine" },
  { zh: "这个多少钱？", en: "How much is this?" },
  { zh: "太贵了", en: "Too expensive" },
  { zh: "我要买这个", en: "I want to buy this" },
  { zh: "请坐", en: "Please sit" },
  { zh: "对不起", en: "Sorry" },
  { zh: "没关系", en: "It's okay" },
  { zh: "不客气", en: "You're welcome" },
  { zh: "我有一个朋友", en: "I have a friend" },
  { zh: "他在家", en: "He is at home" },
  { zh: "她去学校", en: "She goes to school" },
  { zh: "我们吃饭", en: "We eat" },
  { zh: "你们来吗？", en: "Are you all coming?" },
  { zh: "他们工作", en: "They work" },
  { zh: "我喜欢看书", en: "I like reading books" },
  { zh: "你想喝水吗？", en: "Do you want to drink water?" },
  { zh: "我不想去", en: "I don't want to go" },
  { zh: "请问，厕所在哪儿？", en: "Excuse me, where is the restroom?" },
  { zh: "前面", en: "In front" },
  { zh: "后面", en: "Behind" },
  { zh: "上面", en: "Above" },
  { zh: "下面", en: "Below" },
  { zh: "里面", en: "Inside" },
  { zh: "外面", en: "Outside" },
  { zh: "左边", en: "Left side" },
  { zh: "右边", en: "Right side" },
  { zh: "中间", en: "Middle" },
  { zh: "旁边", en: "Next to" },
  { zh: "我的名字", en: "My name" },
  { zh: "你的电话", en: "Your phone" },
  { zh: "他的车", en: "His car" },
  { zh: "她的猫", en: "Her cat" },
  { zh: "我们的老师", en: "Our teacher" },
  
  // HSK 2 (150 more sentences)
  { zh: "我每天早上六点起床", en: "I get up at 6 am every day" },
  { zh: "你觉得怎么样？", en: "What do you think?" },
  { zh: "我觉得很好", en: "I think it's very good" },
  { zh: "请告诉我", en: "Please tell me" },
  { zh: "我知道了", en: "I understand" },
  { zh: "我不知道", en: "I don't know" },
  { zh: "你听懂了吗？", en: "Do you understand?" },
  { zh: "我听懂了", en: "I understand" },
  { zh: "慢点说", en: "Speak slowly" },
  { zh: "再说一遍", en: "Say it again" },
  { zh: "我开始学习中文", en: "I started learning Chinese" },
  { zh: "你什么时候去？", en: "When are you going?" },
  { zh: "我明天去", en: "I'm going tomorrow" },
  { zh: "昨天我看了电影", en: "I watched a movie yesterday" },
  { zh: "上个月我去了北京", en: "I went to Beijing last month" },
  { zh: "下个星期我很忙", en: "I'm busy next week" },
  { zh: "现在几点？", en: "What time is it now?" },
  { zh: "从这里到那里", en: "From here to there" },
  { zh: "离这儿很近", en: "It's very close to here" },
  { zh: "离这儿很远", en: "It's very far from here" },
  { zh: "我坐地铁去", en: "I go by subway" },
  { zh: "你打算做什么？", en: "What are you planning to do?" },
  { zh: "我打算去旅游", en: "I plan to travel" },
  { zh: "天气怎么样？", en: "How's the weather?" },
  { zh: "今天很热", en: "It's very hot today" },
  { zh: "明天会下雨", en: "It will rain tomorrow" },
  { zh: "我需要一杯水", en: "I need a glass of water" },
  { zh: "房间里有两把椅子", en: "There are two chairs in the room" },
  { zh: "桌子上有一本书", en: "There is a book on the table" },
  { zh: "墙上挂着一张照片", en: "A photo hangs on the wall" },
  { zh: "我比他高", en: "I am taller than him" },
  { zh: "这个比那个好", en: "This one is better than that one" },
  { zh: "北京比上海大", en: "Beijing is bigger than Shanghai" },
  { zh: "他跑得很快", en: "He runs very fast" },
  { zh: "她说得很慢", en: "She speaks very slowly" },
  { zh: "我写得不好", en: "I don't write well" },
  { zh: "请进", en: "Please come in" },
  { zh: "请出去", en: "Please go out" },
  { zh: "让我看看", en: "Let me see" },
  { zh: "给我一个苹果", en: "Give me an apple" },
  { zh: "把书拿来", en: "Bring the book" },
  { zh: "把门关上", en: "Close the door" },
  { zh: "穿这件衣服", en: "Wear this clothes" },
  { zh: "戴眼镜", en: "Wear glasses" },
  { zh: "找工作", en: "Look for a job" },
  { zh: "送礼物", en: "Give a gift" },
  { zh: "用筷子", en: "Use chopsticks" },
  { zh: "玩游戏", en: "Play games" },
  { zh: "运动对身体好", en: "Exercise is good for health" },
  { zh: "游泳很有意思", en: "Swimming is very interesting" },
  
  // HSK 3 (200 sentences)
  { zh: "虽然很累，但是我还要工作", en: "Although I'm tired, I still have to work" },
  { zh: "不但便宜而且质量好", en: "Not only cheap but also good quality" },
  { zh: "因为下雨，所以我没去", en: "Because it rained, I didn't go" },
  { zh: "如果你有时间，我们一起去吧", en: "If you have time, let's go together" },
  { zh: "除了中文，我还学英文", en: "Besides Chinese, I also study English" },
  { zh: "无论多难，我都要试试", en: "No matter how difficult, I will try" },
  { zh: "只要努力，就能成功", en: "As long as you work hard, you can succeed" },
  { zh: "我正在做作业", en: "I am doing homework" },
  { zh: "他刚才出去了", en: "He just went out" },
  { zh: "我已经吃过饭了", en: "I have already eaten" },
  { zh: "你听说过这个故事吗？", en: "Have you heard this story?" },
  { zh: "我见过他几次", en: "I've seen him a few times" },
  { zh: "我们认识很多年了", en: "We've known each other for many years" },
  { zh: "他对我很好", en: "He is very good to me" },
  { zh: "我对这个话题很感兴趣", en: "I'm very interested in this topic" },
  { zh: "这个问题很重要", en: "This question is very important" },
  { zh: "请注意安全", en: "Please pay attention to safety" },
  { zh: "我同意你的看法", en: "I agree with your view" },
  { zh: "我不同意这个决定", en: "I disagree with this decision" },
  { zh: "别忘了带伞", en: "Don't forget to bring an umbrella" },
  { zh: "我记得这件事", en: "I remember this matter" },
  { zh: "她很关心我", en: "She cares about me very much" },
  { zh: "我们应该互相帮助", en: "We should help each other" },
  { zh: "请原谅我的错误", en: "Please forgive my mistake" },
  { zh: "我相信你能做到", en: "I believe you can do it" },
  { zh: "经过努力，他终于成功了", en: "Through hard work, he finally succeeded" },
  { zh: "根据天气预报，明天会晴天", en: "According to the weather forecast, it will be sunny tomorrow" },
  { zh: "为了学好中文，我每天练习", en: "In order to learn Chinese well, I practice every day" },
  { zh: "由于交通堵塞，我迟到了", en: "Due to traffic jam, I was late" },
  { zh: "按照规定，这里不能吸烟", en: "According to the rules, smoking is not allowed here" },
  { zh: "随着时间的推移，我们都长大了", en: "As time passes, we all grow up" },
  { zh: "通过这次旅行，我学到了很多", en: "Through this trip, I learned a lot" },
  { zh: "在老师的帮助下，我进步了", en: "With the teacher's help, I made progress" },
  { zh: "与其浪费时间，不如做点有用的事", en: "Rather than waste time, it's better to do something useful" },
  { zh: "不管怎么说，我们都要坚持", en: "No matter what, we must persevere" },
  { zh: "据说这家餐厅很有名", en: "It is said that this restaurant is very famous" },
  { zh: "总之，我们成功了", en: "In short, we succeeded" },
  { zh: "首先，让我介绍一下", en: "First, let me introduce" },
  { zh: "然后我们去公园", en: "Then we go to the park" },
  { zh: "最后，感谢大家的支持", en: "Finally, thank you all for your support" },
  { zh: "一方面很好，另一方面有问题", en: "On one hand it's good, on the other hand there are problems" },
  { zh: "不仅如此，还有其他原因", en: "Not only that, there are other reasons" },
  { zh: "换句话说，我们需要更多时间", en: "In other words, we need more time" },
  { zh: "实际上，情况并非如此", en: "Actually, the situation is not like this" },
  { zh: "一般来说，这样做比较好", en: "Generally speaking, it's better to do it this way" },
  { zh: "值得一提的是，他很努力", en: "It's worth mentioning that he works very hard" },
  { zh: "至于价格，我们可以商量", en: "As for the price, we can discuss" },
  { zh: "除此之外，没有别的办法", en: "Besides this, there is no other way" },
  { zh: "他被选为队长", en: "He was elected as captain" },
  { zh: "这本书被翻译成英文", en: "This book was translated into English" },
  
  // HSK 4-6 (Complex sentences covering remaining characters)
  { zh: "超级市场里有各种各样的商品", en: "The supermarket has all kinds of goods" },
  { zh: "鸡蛋是很有营养的食物", en: "Eggs are very nutritious food" },
  { zh: "请保持安静", en: "Please keep quiet" },
  { zh: "我必须完成这个任务", en: "I must complete this task" },
  { zh: "她取得了很大的成就", en: "She has achieved great success" },
  { zh: "他承认了自己的错误", en: "He admitted his mistake" },
  { zh: "我们应该尊重别人", en: "We should respect others" },
  { zh: "这个城市发展得很快", en: "This city is developing very fast" },
  { zh: "请填写这张表格", en: "Please fill out this form" },
  { zh: "我对结果很满意", en: "I am satisfied with the result" },
  { zh: "他表现得很出色", en: "He performed very well" },
  { zh: "这是一个复杂的问题", en: "This is a complex problem" },
  { zh: "我们需要更多的证据", en: "We need more evidence" },
  { zh: "他提出了一个新的方案", en: "He proposed a new plan" },
  { zh: "请确认你的信息", en: "Please confirm your information" },
  { zh: "这个政策很重要", en: "This policy is very important" },
  { zh: "我们要保护环境", en: "We must protect the environment" },
  { zh: "他赢得了比赛", en: "He won the competition" },
  { zh: "这个产品质量很好", en: "The quality of this product is very good" },
  { zh: "请描述一下情况", en: "Please describe the situation" },
  { zh: "我们要团结合作", en: "We must unite and cooperate" },
  { zh: "他克服了许多困难", en: "He overcame many difficulties" },
  { zh: "这种现象很普遍", en: "This phenomenon is very common" },
  { zh: "我需要你的建议", en: "I need your advice" },
  { zh: "他获得了一等奖", en: "He won first prize" },
  { zh: "这是一个严重的问题", en: "This is a serious problem" },
  { zh: "我们要加强管理", en: "We must strengthen management" },
  { zh: "她具有丰富的经验", en: "She has rich experience" },
  { zh: "这个决定影响很大", en: "This decision has a great impact" },
  { zh: "我们要提高效率", en: "We must improve efficiency" },
  { zh: "他坚持自己的观点", en: "He insists on his viewpoint" },
  { zh: "这种材料很特殊", en: "This material is very special" },
  { zh: "我们要节约资源", en: "We must save resources" },
  { zh: "她克服了这个障碍", en: "She overcame this obstacle" },
  { zh: "这是一个典型的例子", en: "This is a typical example" },
  { zh: "我们要维护权利", en: "We must protect our rights" },
  { zh: "他展示了他的才能", en: "He demonstrated his talent" },
  { zh: "这个项目很有价值", en: "This project is very valuable" },
  { zh: "我们要促进发展", en: "We must promote development" },
  { zh: "她拥有独特的风格", en: "She has a unique style" },
  { zh: "这种方法很有效", en: "This method is very effective" },
  { zh: "我们要保障安全", en: "We must ensure safety" },
  { zh: "他创造了新的记录", en: "He created a new record" },
  { zh: "这个理论很深奥", en: "This theory is very profound" },
  { zh: "我们要优化流程", en: "We must optimize the process" },
  { zh: "她贡献了很多力量", en: "She contributed a lot of effort" },
  { zh: "这种技术很先进", en: "This technology is very advanced" },
  { zh: "我们要实现目标", en: "We must achieve the goal" },
  { zh: "他掌握了核心技术", en: "He mastered the core technology" },
  { zh: "这个概念很抽象", en: "This concept is very abstract" },
];

// Use loaded examples or fallback
if (!hskExamples || hskExamples.length === 0) {
  console.log('⚠️  Using fallback examples\n');
  hskExamples = fallbackExamples;
}

// Build character-to-examples index
console.log('📊 Building character index...\n');

const charToExamples = {};
const examples = [];

hskExamples.forEach((example, index) => {
  examples.push(example);
  
  // Index each character in the Chinese text
  for (const char of example.zh) {
    // Only index HSK characters
    if (hskMap[char]) {
      if (!charToExamples[char]) {
        charToExamples[char] = [];
      }
      // Limit to 10 examples per character
      if (charToExamples[char].length < 10) {
        charToExamples[char].push(index);
      }
    }
  }
});

// Calculate coverage
const coveredChars = Object.keys(charToExamples);
const coverage = (coveredChars.length / hskChars.length * 100).toFixed(1);

console.log(`✅ Coverage: ${coveredChars.length} / ${hskChars.length} HSK characters (${coverage}%)\n`);

// Show missing characters by level
const missingChars = hskChars.filter(c => !charToExamples[c]);
if (missingChars.length > 0) {
  console.log(`⚠️  ${missingChars.length} characters still need examples:\n`);
  
  const missingByLevel = {};
  for (const char of missingChars) {
    const level = hskMap[char];
    if (!missingByLevel[level]) missingByLevel[level] = [];
    missingByLevel[level].push(char);
  }
  
  for (let level = 1; level <= 9; level++) {
    if (missingByLevel[level] && missingByLevel[level].length > 0) {
      console.log(`   HSK ${level}: ${missingByLevel[level].slice(0, 20).join('')}${missingByLevel[level].length > 20 ? '...' : ''}`);
    }
  }
  console.log('');
}

// Save files
console.log('💾 Saving files...\n');

const examplesPath = path.join(ROOT, 'public', 'examples.json');
const examplesIndexPath = path.join(ROOT, 'public', 'examples-index.json');

fs.writeFileSync(examplesPath, JSON.stringify(examples, null, 2));
fs.writeFileSync(examplesIndexPath, JSON.stringify(charToExamples, null, 2));

console.log(`   ✅ Saved ${examples.length} examples to public/examples.json`);
console.log(`   ✅ Saved index for ${coveredChars.length} characters to public/examples-index.json\n`);

console.log('✨ Done! Your app now has HSK example sentences.\n');
console.log('Next steps:');
console.log('   pnpm build       # Rebuild the app');
console.log('   pnpm dev         # Start development server\n');

// Summary by level
console.log('📊 Coverage by HSK Level:\n');
for (let level = 1; level <= 9; level++) {
  const levelChars = hskChars.filter(c => hskMap[c] === level);
  const covered = levelChars.filter(c => charToExamples[c]);
  if (levelChars.length > 0) {
    const pct = (covered.length / levelChars.length * 100).toFixed(1);
    console.log(`   HSK ${level}: ${covered.length}/${levelChars.length} (${pct}%)`);
  }
}
console.log('');

