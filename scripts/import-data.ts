import { PrismaClient } from "@prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import * as fs from "fs";
import * as path from "path";

// 创建 SQLite adapter
const datasourceUrl = process.env.DATABASE_URL || "file:./dev.db";
const adapter = new PrismaBetterSqlite3({
  url: datasourceUrl,
});
const prisma = new PrismaClient({ adapter });

interface ParsedWord {
  character: string;
  rank: number | null;
  frequency: number | null;
  jyutping: string;
  homophones: string | null;
  collocations: string | null;
  examples: string | null;
}

/**
 * 解析单个数据块
 */
function parseWordBlock(block: string): ParsedWord | null {
  const lines = block.trim().split("\n").map((line) => line.trim());

  if (lines.length === 0) return null;

  const result: ParsedWord = {
    character: "",
    rank: null,
    frequency: null,
    jyutping: "",
    homophones: null,
    collocations: null,
    examples: null,
  };

  // 解析第一行：【字】 排名: #数字 | 频率: 数字
  const firstLine = lines[0];
  const charMatch = firstLine.match(/【(.+?)】/);
  if (charMatch) {
    result.character = charMatch[1];
  }

  const rankMatch = firstLine.match(/排名:\s*#(\d+)/);
  if (rankMatch) {
    result.rank = parseInt(rankMatch[1], 10);
  }

  const freqMatch = firstLine.match(/频率:\s*(\d+)/);
  if (freqMatch) {
    result.frequency = parseInt(freqMatch[1], 10);
  }

  // 解析后续行
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];

    if (line.startsWith("粤拼:")) {
      result.jyutping = line.replace("粤拼:", "").trim();
    } else if (line.startsWith("同音字:")) {
      result.homophones = line.replace("同音字:", "").trim() || null;
    } else if (line.startsWith("配搭點:") || line.startsWith("配搭点:")) {
      result.collocations = line.replace(/配搭[點点]:/, "").trim() || null;
    } else if (line.startsWith("词例:")) {
      result.examples = line.replace("词例:", "").trim() || null;
    }
  }

  // 验证必填字段
  if (!result.character || !result.jyutping) {
    console.warn(`⚠️  跳过无效数据块: ${block.substring(0, 50)}...`);
    return null;
  }

  return result;
}

/**
 * 读取并解析数据文件
 */
function parseDataFile(content: string): ParsedWord[] {
  // 按空行分割数据块（兼容 \r\n\r\n 和 \n\n）
  const blocks = content.split(/\r?\n\s*\r?\n/);

  const words: ParsedWord[] = [];

  for (const block of blocks) {
    const trimmed = block.trim();
    if (!trimmed) continue;

    const word = parseWordBlock(trimmed);
    if (word) {
      words.push(word);
    }
  }

  return words;
}

/**
 * 主函数
 */
async function main() {
  console.log("🚀 开始导入粤语词汇数据...\n");

  try {
    // 读取数据文件
    const dataFilePath = path.join(process.cwd(), "chinese_high_freq_3500_formatted.txt");

    if (!fs.existsSync(dataFilePath)) {
      throw new Error(`数据文件不存在: ${dataFilePath}`);
    }

    console.log(`📖 读取数据文件: ${dataFilePath}`);
    const fileContent = fs.readFileSync(dataFilePath, "utf-8");

    // 解析数据
    console.log("🔍 解析数据中...");
    const words = parseDataFile(fileContent);
    console.log(`✅ 解析完成，共 ${words.length} 条词汇\n`);

    if (words.length === 0) {
      console.log("⚠️  没有数据需要导入");
      return;
    }

    // 清空现有数据
    console.log("🗑️  清空现有数据...");
    await prisma.word.deleteMany({});
    console.log("✅ 现有数据已清空\n");

    // 逐条插入数据（SQLite 兼容方式）
    console.log("💾 插入数据到数据库...\n");
    let successCount = 0;
    let failCount = 0;

    for (let i = 0; i < words.length; i++) {
      const word = words[i];

      try {
        await prisma.word.create({
          data: word,
        });
        successCount++;
        console.log(`✅ [${successCount}/${words.length}] 成功导入: 【${word.character}】 ${word.jyutping}`);
      } catch (error) {
        failCount++;
        console.error(`❌ [${i + 1}/${words.length}] 导入失败: 【${word.character}】`, error);
      }
    }

    console.log("\n✨ 数据导入完成！");
    console.log(`📊 成功: ${successCount} 条，失败: ${failCount} 条`);

    // 显示数据库统计信息
    const stats = await prisma.word.aggregate({
      _count: { id: true },
    });
    console.log(`📈 数据库当前词汇总数: ${stats._count.id}`);

  } catch (error) {
    console.error("\n❌ 导入失败:", error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// 执行主函数
main()
  .then(() => {
    console.log("\n✅ 脚本执行完成");
    process.exit(0);
  })
  .catch((error) => {
    console.error("\n❌ 脚本执行出错:", error);
    process.exit(1);
  });
