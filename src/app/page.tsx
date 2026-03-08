import Link from "next/link";
import { prisma } from "@/lib/prisma";
import {
  Database,
  BookOpen,
  Brain,
  CheckCircle,
  Rocket,
  Settings,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ReviewDialog } from "./review-dialog";

// 禁用静态缓存，确保实时显示数据库数据
export const dynamic = 'force-dynamic';

async function getStats() {
  const [total, newWords, learning, mastered] = await Promise.all([
    prisma.word.count(),
    prisma.word.count({ where: { status: "NEW" } }),
    prisma.word.count({ where: { status: "LEARNING" } }),
    prisma.word.count({ where: { status: "MASTERED" } }),
  ]);

  return { total, newWords, learning, mastered };
}

export default async function HomePage() {
  const stats = await getStats();

  const statsCards = [
    {
      title: "词库总数",
      value: stats.total,
      icon: Database,
      color: "text-slate-600",
      bgColor: "bg-slate-100",
      href: "/admin",
    },
    {
      title: "待学习",
      value: stats.newWords,
      icon: BookOpen,
      color: "text-amber-600",
      bgColor: "bg-amber-100",
      href: "/admin?status=NEW",
    },
    {
      title: "学习中",
      value: stats.learning,
      icon: Brain,
      color: "text-blue-600",
      bgColor: "bg-blue-100",
      href: "/admin?status=LEARNING",
    },
    {
      title: "已掌握",
      value: stats.mastered,
      icon: CheckCircle,
      color: "text-emerald-600",
      bgColor: "bg-emerald-100",
      href: "/admin?status=MASTERED",
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white/80 backdrop-blur-sm">
        <div className="mx-auto max-w-6xl px-6 py-8">
          <h1 className="text-4xl font-bold tracking-tight text-slate-900">
            YueLearn 粤语斩
          </h1>
          <p className="mt-2 text-lg text-slate-600">
            你的专属粤语高频词学习神器
          </p>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-6 py-12">
        {/* Stats Grid */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {statsCards.map((card) => {
            const Icon = card.icon;
            return (
              <Link href={card.href} key={card.title}>
                <Card className="border-slate-200 transition-all hover:shadow-lg hover:border-slate-300 cursor-pointer">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                    <CardTitle className="text-sm font-medium text-slate-600">
                      {card.title}
                    </CardTitle>
                    <div className={`rounded-lg p-2.5 ${card.bgColor}`}>
                      <Icon className={`h-5 w-5 ${card.color}`} />
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-slate-900">
                      {card.value.toLocaleString()}
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>

        {/* Action Buttons */}
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Link href="/learn" className="sm:col-span-1">
            <Button
              variant="default"
              className="h-16 w-full bg-slate-900 text-lg font-medium text-slate-50 hover:bg-slate-800"
            >
              <Rocket className="mr-2 h-5 w-5" />
              开始学习
            </Button>
          </Link>

          <ReviewDialog masteredCount={stats.mastered} />

          <Link href="/admin" className="sm:col-span-1">
            <Button
              variant="outline"
              className="h-16 w-full border-2 border-slate-200 text-lg font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900"
            >
              <Settings className="mr-2 h-5 w-5" />
              词库管理
            </Button>
          </Link>
        </div>

        {/* Progress Bar */}
        <div className="mt-12 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-semibold text-slate-900">学习进度</h3>
            <span className="text-sm text-slate-600">
              {stats.total > 0
                ? Math.round(((stats.mastered + stats.learning) / stats.total) * 100)
                : 0}
              % 完成
            </span>
          </div>
          <div className="h-3 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full bg-gradient-to-r from-blue-500 to-emerald-500 transition-all duration-500"
              style={{
                width: `${
                  stats.total > 0
                    ? ((stats.mastered + stats.learning) / stats.total) * 100
                    : 0
                }%`,
              }}
            />
          </div>
          <p className="mt-3 text-sm text-slate-500">
            已学习 <span className="font-medium text-slate-700">{stats.mastered + stats.learning}</span>{" "}
            个词汇，还有 <span className="font-medium text-slate-700">{stats.newWords}</span> 个待学习
          </p>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-6 py-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-500">
            <p>
              &copy; {new Date().getFullYear()} <a href="https://wangjichenglawyer.cn" className="text-slate-700 hover:text-slate-900">王吉成律师</a>
              <span className="mx-2">|</span>
              江西吉泰律师事务所
            </p>
            <p>YueLearn 粤语斩 v1.0</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
