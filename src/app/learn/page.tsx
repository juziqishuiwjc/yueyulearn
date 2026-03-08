"use client";

import { useEffect, useState } from "react";
import { Trophy, Home, ArrowRight, Volume2, CheckCircle2, XCircle, Loader2, BookOpen } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

type QuizData = {
  word: {
    id: number;
    character: string;
    jyutping: string;
    homophones: string | null;
    collocations: string | null;
    examples: string | null;
    rank: number | null;
    frequency: number | null;
  };
  options: string[];
};

type QuizState = "idle" | "answered" | "loading";

export default function LearnPage() {
  const [quizData, setQuizData] = useState<QuizData | null>(null);
  const [quizState, setQuizState] = useState<QuizState>("idle");
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isNextLoading, setIsNextLoading] = useState(false);

  // 加载下一题
  const loadNext = async () => {
    // 立即设置加载状态，防止用户连续点击
    setIsLoading(true);
    setIsNextLoading(true);
    setQuizState("loading");
    setSelectedOption(null);
    setIsCorrect(null);

    try {
      // 获取当前词 ID（用于排除，避免死循环）
      const currentWordId = quizData?.word?.id;

      // 构建 URL，传递 currentWordId 参数
      const url = currentWordId
        ? `/api/word/quiz?currentWordId=${currentWordId}`
        : "/api/word/quiz";

      const response = await fetch(url);
      const data = await response.json();

      if (data.word) {
        setQuizData(data);
        setQuizState("idle");
      } else {
        setQuizData(null);
      }
    } catch (error) {
      console.error("Error fetching quiz:", error);
      setQuizData(null);
    } finally {
      setIsLoading(false);
      setIsNextLoading(false);
    }
  };

  // 初始化加载
  useEffect(() => {
    loadNext();
  }, []);

  // 选择答案
  const handleSelect = async (option: string) => {
    if (!quizData || quizState !== "idle") return;

    const correct = option === quizData.word.jyutping;
    setSelectedOption(option);
    setIsCorrect(correct);
    setQuizState("answered");

    // 更新学习状态
    try {
      await fetch("/api/word/update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: quizData.word.id,
          status: correct ? "MASTERED" : "LEARNING",
        }),
      });
    } catch (error) {
      console.error("Error updating word status:", error);
    }
  };

  // 初始加载中
  if (isLoading && !quizData) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-slate-50 to-white">
        <div className="text-center">
          <Loader2 className="mx-auto h-12 w-12 animate-spin text-slate-600" />
          <p className="mt-4 text-slate-600">加载中...</p>
        </div>
      </div>
    );
  }

  // 完成所有词汇
  if (!quizData) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-slate-50 to-white px-4">
        <Card className="max-w-md text-center shadow-xl">
          <CardContent className="p-8">
            <div className="mb-6 flex justify-center">
              <Trophy className="h-24 w-24 text-amber-400" />
            </div>
            <h1 className="mb-3 text-3xl font-bold text-slate-900">
              🎉 太棒了！
            </h1>
            <p className="mb-8 text-slate-600">
              你已经学完所有词汇！
            </p>
            <a
              href="/"
              className="inline-flex h-12 w-full items-center justify-center rounded-lg bg-slate-900 px-4 text-lg font-medium text-white transition-colors hover:bg-slate-800"
            >
              <Home className="mr-2 h-5 w-5" />
              返回首页
            </a>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { word, options } = quizData;

  // 获取语境提示内容（优先使用词例，否则使用配搭点）
  const contextHint = word.examples || word.collocations;

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white/80 backdrop-blur-sm">
        <div className="mx-auto max-w-2xl px-6 py-4">
          <div className="flex items-center justify-between">
            <h1 className="text-lg font-bold text-slate-900">
              YueLearn 粤语斩
            </h1>
            <a
              href="/"
              className="text-sm text-slate-600 transition-colors hover:text-slate-900"
            >
              返回首页
            </a>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex min-h-[calc(100vh-65px)] flex-col items-center justify-center px-4 py-8">
        {/* Progress Info */}
        <div className="mb-6 text-center">
          <p className="text-sm text-slate-500">
            排名 #{word.rank || "N/A"} · 频率 {word.frequency?.toLocaleString() || "N/A"}
          </p>
        </div>

        {/* Character Card */}
        <Card className="mb-4 w-full max-w-md bg-gradient-to-br from-slate-50 to-slate-100 shadow-xl">
          <CardContent className="flex flex-col items-center p-8">
            <div className="text-8xl font-bold text-slate-900">
              {word.character}
            </div>
            <p className="mt-3 text-sm text-slate-500">
              选择正确的粤拼发音
            </p>
          </CardContent>
        </Card>

        {/* Context Hint (语境提示) */}
        {contextHint && (
          <div className="mb-6 w-full max-w-md">
            <div className="flex items-center justify-center rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-center">
              <BookOpen className="mr-2 h-4 w-4 flex-shrink-0 text-amber-600" />
              <span className="text-sm font-medium text-amber-800">词例：</span>
              <span className="ml-1 text-sm text-amber-900">{contextHint}</span>
            </div>
          </div>
        )}

        {/* Options */}
        <div className="w-full max-w-md space-y-3">
          {options.map((option, index) => {
            const isSelected = selectedOption === option;
            const isRightAnswer = option === word.jyutping;
            const showResult = quizState === "answered";

            let buttonClass = "w-full h-16 text-lg font-medium transition-all relative ";

            if (showResult) {
              if (isRightAnswer) {
                buttonClass += "bg-emerald-500 text-white shadow-lg shadow-emerald-200 ";
              } else if (isSelected && !isRightAnswer) {
                buttonClass += "bg-red-500 text-white shadow-lg shadow-red-200 ";
              } else {
                buttonClass += "bg-slate-100 text-slate-400 ";
              }
            } else {
              buttonClass =
                "w-full h-16 text-lg font-medium bg-white border-2 border-slate-200 text-slate-700 hover:border-slate-400 hover:bg-slate-50 transition-all active:scale-[0.98] ";
            }

            return (
              <button
                key={index}
                onClick={() => handleSelect(option)}
                disabled={showResult || isNextLoading}
                className={buttonClass}
              >
                <div className="flex items-center justify-center gap-3">
                  {showResult && isRightAnswer && (
                    <CheckCircle2 className="h-5 w-5" />
                  )}
                  {showResult && isSelected && !isRightAnswer && (
                    <XCircle className="h-5 w-5" />
                  )}
                  <span>{option}</span>
                  {showResult && isRightAnswer && <Volume2 className="ml-2 h-5 w-5" />}
                </div>
              </button>
            );
          })}
        </div>

        {/* Result Card (显示在回答后) */}
        {quizState === "answered" && (
          <Card className="mt-8 w-full max-w-md border-2 border-slate-200 bg-white shadow-xl">
            <CardContent className="p-6">
              {/* Result Header */}
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {isCorrect ? (
                    <>
                      <CheckCircle2 className="h-6 w-6 text-emerald-500" />
                      <span className="font-semibold text-emerald-600">回答正确！</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="h-6 w-6 text-red-500" />
                      <span className="font-semibold text-red-600">回答错误</span>
                    </>
                  )}
                </div>
              </div>

              {/* Word Details */}
              <div className="space-y-4">
                {/* Jyutping */}
                <div>
                  <p className="text-xs font-medium text-slate-500">粤拼</p>
                  <p className="mt-1 text-xl font-semibold text-blue-600">
                    {word.jyutping}
                  </p>
                </div>

                {/* Homophones */}
                {word.homophones && (
                  <div>
                    <p className="text-xs font-medium text-slate-500">同音字</p>
                    <p className="mt-1 text-sm text-slate-700">{word.homophones}</p>
                  </div>
                )}

                {/* Collocations */}
                {word.collocations && (
                  <div>
                    <p className="text-xs font-medium text-slate-500">配搭点</p>
                    <p className="mt-1 text-sm text-slate-700">{word.collocations}</p>
                  </div>
                )}

                {/* Examples */}
                {word.examples && (
                  <div>
                    <p className="text-xs font-medium text-slate-500">词例</p>
                    <p className="mt-1 text-sm text-slate-700">{word.examples}</p>
                  </div>
                )}
              </div>

              {/* Next Button */}
              <button
                onClick={loadNext}
                disabled={isNextLoading}
                className="mt-6 flex h-14 w-full items-center justify-center rounded-lg bg-slate-900 px-4 text-lg font-medium text-white transition-all hover:bg-slate-800 active:scale-95 disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {isNextLoading ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    加载中...
                  </>
                ) : (
                  <>
                    下一个
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </>
                )}
              </button>
            </CardContent>
          </Card>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-2xl px-6 py-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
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
