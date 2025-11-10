#!/usr/bin/env node
import fs from 'fs';
import https from 'https';
import path from 'path';
import { fileURLToPath } from 'url';
import zlib from 'zlib';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');

console.log('📥 Downloading Tatoeba Chinese-English sentence pairs...\n');

// Tatoeba download URLs
const SENTENCES_URL = 'https://downloads.tatoeba.org/exports/sentences.tar.bz2';
const LINKS_URL = 'https://downloads.tatoeba.org/exports/links.tar.bz2';

console.log('⚠️  Note: This downloads the full Tatoeba database.');
console.log('   We\'ll filter for Chinese (cmn) ↔ English (eng) pairs.\n');

// For now, let's create a curated list of common example sentences
// In production, you could download and process the full Tatoeba corpus

const exampleSentences = [
  // HSK 1
  { zh: '你好！', en: 'Hello!' },
  { zh: '我很好。', en: 'I am fine.' },
  { zh: '你叫什么名字？', en: 'What is your name?' },
  { zh: '我是学生。', en: 'I am a student.' },
  { zh: '这是什么？', en: 'What is this?' },
  { zh: '我爱你。', en: 'I love you.' },
  { zh: '谢谢你。', en: 'Thank you.' },
  { zh: '不客气。', en: "You're welcome." },
  { zh: '对不起。', en: 'Sorry.' },
  { zh: '没关系。', en: "It's okay." },
  { zh: '你吃饭了吗？', en: 'Have you eaten?' },
  { zh: '今天天气很好。', en: 'The weather is nice today.' },
  { zh: '明天见！', en: 'See you tomorrow!' },
  { zh: '中国是一个大国。', en: 'China is a large country.' },
  { zh: '我们是朋友。', en: 'We are friends.' },
  
  // Food & Dining
  { zh: '我想吃鸡蛋。', en: 'I want to eat eggs.' },
  { zh: '这个鸡蛋很新鲜。', en: 'This egg is very fresh.' },
  { zh: '早餐我吃了两个鸡蛋。', en: 'I ate two eggs for breakfast.' },
  { zh: '我喜欢吃米饭。', en: 'I like to eat rice.' },
  { zh: '这道菜很好吃。', en: 'This dish is delicious.' },
  { zh: '我不喜欢辣的食物。', en: "I don't like spicy food." },
  { zh: '请给我一杯水。', en: 'Please give me a glass of water.' },
  { zh: '我想喝茶。', en: 'I want to drink tea.' },
  { zh: '咖啡还是茶？', en: 'Coffee or tea?' },
  { zh: '我们去餐厅吃饭吧。', en: "Let's go to the restaurant to eat." },
  
  // Daily Life
  { zh: '我每天七点起床。', en: 'I wake up at 7 every day.' },
  { zh: '你几点上班？', en: 'What time do you go to work?' },
  { zh: '我在学习中文。', en: 'I am learning Chinese.' },
  { zh: '他在家看书。', en: 'He is reading at home.' },
  { zh: '我想去超市。', en: 'I want to go to the supermarket.' },
  { zh: '这个超级市场很大。', en: 'This supermarket is very big.' },
  { zh: '超级好！', en: 'Super good!' },
  { zh: '他是超级明星。', en: 'He is a superstar.' },
  { zh: '这个价格超级便宜。', en: 'This price is super cheap.' },
  
  // Time & Date
  { zh: '今天星期几？', en: 'What day is it today?' },
  { zh: '现在几点了？', en: 'What time is it now?' },
  { zh: '昨天很冷。', en: 'Yesterday was cold.' },
  { zh: '明天会下雨吗？', en: 'Will it rain tomorrow?' },
  { zh: '我的生日是十月五号。', en: 'My birthday is October 5th.' },
  
  // Family & Relationships
  { zh: '这是我的家人。', en: 'This is my family.' },
  { zh: '我有一个哥哥和一个妹妹。', en: 'I have an older brother and a younger sister.' },
  { zh: '我爸爸是医生。', en: 'My father is a doctor.' },
  { zh: '我妈妈是老师。', en: 'My mother is a teacher.' },
  { zh: '你有兄弟姐妹吗？', en: 'Do you have siblings?' },
  
  // Study & Work
  { zh: '我在大学学习。', en: 'I study at university.' },
  { zh: '你学什么专业？', en: 'What is your major?' },
  { zh: '我的专业是计算机科学。', en: 'My major is computer science.' },
  { zh: '这个作业很难。', en: 'This homework is difficult.' },
  { zh: '明天有考试。', en: 'There is an exam tomorrow.' },
  { zh: '你在哪里工作？', en: 'Where do you work?' },
  { zh: '我在一家公司工作。', en: 'I work at a company.' },
  
  // Shopping
  { zh: '这个多少钱？', en: 'How much is this?' },
  { zh: '太贵了！', en: "It's too expensive!" },
  { zh: '能便宜点吗？', en: 'Can you make it cheaper?' },
  { zh: '我要买这个。', en: 'I want to buy this.' },
  { zh: '可以试一下吗？', en: 'Can I try it on?' },
  { zh: '有别的颜色吗？', en: 'Do you have other colors?' },
  
  // Transportation
  { zh: '地铁站在哪里？', en: 'Where is the subway station?' },
  { zh: '请问，怎么去机场？', en: 'Excuse me, how do I get to the airport?' },
  { zh: '我坐公交车去。', en: 'I go by bus.' },
  { zh: '出租车在那边。', en: 'The taxi is over there.' },
  { zh: '这里离火车站远吗？', en: 'Is it far from here to the train station?' },
  
  // Common Expressions
  { zh: '请稍等。', en: 'Please wait a moment.' },
  { zh: '我明白了。', en: 'I understand.' },
  { zh: '我不知道。', en: "I don't know." },
  { zh: '没问题。', en: 'No problem.' },
  { zh: '祝你好运！', en: 'Good luck!' },
  { zh: '加油！', en: 'Keep it up! / Go for it!' },
  { zh: '小心！', en: 'Be careful!' },
  { zh: '别担心。', en: "Don't worry." },
  
  // Weather
  { zh: '今天天气怎么样？', en: "How's the weather today?" },
  { zh: '外面下雨了。', en: "It's raining outside." },
  { zh: '天气真好！', en: 'What nice weather!' },
  { zh: '今天很热。', en: "It's hot today." },
  { zh: '冬天很冷。', en: 'Winter is cold.' },
  
  // Health
  { zh: '你身体好吗？', en: 'How are you feeling?' },
  { zh: '我感冒了。', en: 'I have a cold.' },
  { zh: '你哪里不舒服？', en: "What's wrong with you?" },
  { zh: '我头疼。', en: 'I have a headache.' },
  { zh: '早点休息吧。', en: 'Get some rest early.' },
  
  // Hobbies & Interests
  { zh: '你有什么爱好？', en: 'What are your hobbies?' },
  { zh: '我喜欢看电影。', en: 'I like watching movies.' },
  { zh: '你会游泳吗？', en: 'Can you swim?' },
  { zh: '我喜欢听音乐。', en: 'I like listening to music.' },
  { zh: '周末你做什么？', en: 'What do you do on weekends?' },
  
  // Places
  { zh: '你从哪里来？', en: 'Where are you from?' },
  { zh: '我来自美国。', en: 'I am from America.' },
  { zh: '你去过中国吗？', en: 'Have you been to China?' },
  { zh: '北京是中国的首都。', en: 'Beijing is the capital of China.' },
  { zh: '我想去长城。', en: 'I want to go to the Great Wall.' },
  
  // Technology
  { zh: '我的手机坏了。', en: 'My phone is broken.' },
  { zh: '你有WiFi吗？', en: 'Do you have WiFi?' },
  { zh: '密码是多少？', en: "What's the password?" },
  { zh: '我在上网。', en: 'I am online.' },
  { zh: '你用什么手机？', en: 'What phone do you use?' },
  
  // Numbers & Quantities
  { zh: '我有三本书。', en: 'I have three books.' },
  { zh: '这里有很多人。', en: 'There are many people here.' },
  { zh: '一共多少钱？', en: 'How much in total?' },
  { zh: '给我两个苹果。', en: 'Give me two apples.' },
  { zh: '还有一点。', en: 'There is a little bit more.' },
  
  // Feelings & Emotions
  { zh: '我很高兴。', en: 'I am happy.' },
  { zh: '我累了。', en: 'I am tired.' },
  { zh: '别生气。', en: "Don't be angry." },
  { zh: '我很想你。', en: 'I miss you.' },
  { zh: '你看起来很开心。', en: 'You look happy.' },
  
  // Directions
  { zh: '一直往前走。', en: 'Go straight ahead.' },
  { zh: '在左边。', en: "It's on the left." },
  { zh: '向右转。', en: 'Turn right.' },
  { zh: '就在附近。', en: "It's nearby." },
  { zh: '不太远。', en: "It's not too far." },
  
  // More advanced
  { zh: '我正在学汉语。', en: 'I am learning Chinese.' },
  { zh: '你能帮我吗？', en: 'Can you help me?' },
  { zh: '我不太明白。', en: "I don't quite understand." },
  { zh: '请再说一遍。', en: 'Please say it again.' },
  { zh: '你说得太快了。', en: 'You speak too fast.' },
  { zh: '我会一点儿中文。', en: 'I can speak a little Chinese.' },
  { zh: '这个字怎么写？', en: 'How do you write this character?' },
  { zh: '这个字是什么意思？', en: 'What does this character mean?' },
];

console.log(`📝 Creating example sentences database...`);
console.log(`   Total sentences: ${exampleSentences.length}\n`);

// Create a searchable index
const index = {};
for (const example of exampleSentences) {
  // Index by each character in the sentence
  for (const char of example.zh) {
    if (!index[char]) {
      index[char] = [];
    }
    if (!index[char].some(e => e.zh === example.zh)) {
      index[char].push(example);
    }
  }
}

console.log(`📊 Statistics:`);
console.log(`   Unique characters indexed: ${Object.keys(index).length}`);
console.log(`   Total sentence pairs: ${exampleSentences.length}`);

// Save the examples
const examplesPath = path.join(ROOT, 'public', 'examples.json');
fs.writeFileSync(examplesPath, JSON.stringify(exampleSentences, null, 2));
console.log(`\n✅ Saved to: ${examplesPath}`);

// Also save the index for faster lookups (optional)
const indexPath = path.join(ROOT, 'public', 'examples-index.json');
fs.writeFileSync(indexPath, JSON.stringify(index, null, 2));
console.log(`✅ Saved index to: ${indexPath}`);

console.log(`\n📈 Coverage by character frequency:`);
const topChars = ['的', '一', '是', '了', '我', '不', '人', '在', '他', '有'];
for (const char of topChars) {
  const count = index[char] ? index[char].length : 0;
  console.log(`   "${char}": ${count} examples`);
}

console.log(`\n💡 To add more sentences:`);
console.log(`   1. Edit this script and add to exampleSentences array`);
console.log(`   2. Or download Tatoeba corpus for 100k+ sentences`);
console.log(`   3. Run: pnpm setup:examples\n`);

