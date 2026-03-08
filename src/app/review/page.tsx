"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Trophy, X, Check, RotateCcw, Home, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

interface ReviewWord {
  word: {
    id: number;
    character: string;
    jyutping: string;
    homophones: string | null;
    collocations: string | null;
    examples: string | null;
  };
  options: string[];
}

interface ReviewResult {
  word: { character: string; jyutping: string };
  selected: string;
  correct: boolean;
}

function ReviewContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const count = parseInt(searchParams.get("count") || "20", 10);

  const [words, setWords] = useState<ReviewWord[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [results, setResults] = useState<ReviewResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchReviewData() {
      try {
        const res = await fetch(`/api/words/review?count=${count}`);
        if (!res.ok) throw new Error("Failed to fetch review data");
        const data = await res.json();
        if (data.words.length === 0) {
          setError("暂无已掌握词汇可复习");
        } else {
          setWords(data.words);
        }
      } catch (err) {
        setError("加载失败，请稍后重试");
      } finally {
        setLoading(false);
      }
    }
    fetchReviewData();
  }, [count]);

  const currentWord = words[currentIndex];
  const correctAnswer = currentWord?.word.jyutping;
  const isCorrect = selectedAnswer === correctAnswer;

  const handleAnswer = async (option: string) => {
    if (showResult) return;
    setSelectedAnswer(option);
    setShowResult(true);

    const result: ReviewResult = {
      word: { character: currentWord.word.character, jyutping: currentWord.word.jyutping },
      selected: option,
      correct: option === correctAnswer,
    };
    setResults((prev) => [...prev, result]);

    // If wrong, reset word status to NEW
    if (option !== correctAnswer) {
      await fetch("/api/words/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: currentWord.word.id, type: "single" }),
      });
    }
  };

  const handleNext = () => {
    if (currentIndex < words.length - 1) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedAnswer(null);
      setShowResult(false);
    }
  };

  const getButtonClass = (option: string) => {
    if (!showResult) {
      return "bg-white border-2 border-slate-200 text-slate-700 hover:bg-violet-50 hover:border-violet-300";
    }
    if (option === correctAnswer) {
      return "bg-emerald-500 border-2 border-emerald-500 text-white";
    }
    if (option === selectedAnswer && !isCorrect) {
      return "bg-red-500 border-2 border-red-500 text-white";
    }
    return "bg-slate-100 border-2 border-slate-200 text-slate-400";
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-violet-50 to-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-violet-600 mx-auto mb-4" />
          <p className="text-slate-600">加载复习词汇中...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-violet-50 to-white flex items-center justify-center">
        <Card className="max-w-md mx-4">
          <CardContent className="pt-6 text-center">
            <p className="text-slate-600 mb-4">{error}</p>
            <Button onClick={() => router.push("/")} variant="outline">
              返回首页
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (currentIndex >= words.length) {
    // Summary page
    const correctCount = results.filter((r) => r.correct).length;
    const wrongCount = results.length - correctCount;
    const accuracy = Math.round((correctCount / results.length) * 100);

    return (
      <div className="min-h-screen bg-gradient-to-b from-violet-50 to-white py-12 px-4">
        <div className="max-w-2xl mx-auto">
          <Card className="border-violet-200">
            <CardContent className="pt-8 pb-6">
              <div className="text-center mb-8">
                <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-violet-100 mb-4">
                  <Trophy className="h-10 w-10 text-violet-600" />
                </div>
                <h1 className="text-3xl font-bold text-slate-900 mb-2">复习完成！</h1>
                <p className="text-slate-600">你完成了 {results.length} 个词汇的挑战</p>
              </div>

              <div className="grid grid-cols-3 gap-4 mb-8">
                <div className="text-center p-4 bg-emerald-50 rounded-lg">
                  <div className="text-3xl font-bold text-emerald-600">{correctCount}</div>
                  <div className="text-sm text-slate-600">正确</div>
                </div>
                <div className="text-center p-4 bg-red-50 rounded-lg">
                  <div className="text-3xl font-bold text-red-600">{wrongCount}</div>
                  <div className="text-sm text-slate-600">错误</div>
                </div>
                <div className="text-center p-4 bg-violet-50 rounded-lg">
                  <div className="text-3xl font-bold text-violet-600">{accuracy}%</div>
                  <div className="text-sm text-slate-600">正确率</div>
                </div>
              </div>

              {wrongCount > 0 && (
                <div className="mb-6">
                  <h3 className="font-semibold text-slate-900 mb-3">需要重新学习的词汇</h3>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {results
                      .filter((r) => !r.correct)
                      .map((r, i) => (
                        <div key={i} className="flex items-center justify-between p-3 bg-red-50 rounded-lg">
                          <span className="font-medium text-slate-900">{r.word.character}</span>
                          <span className="text-sm text-slate-600">{r.word.jyutping}</span>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              <div className="flex gap-3">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => router.push("/")}
                >
                  <Home className="mr-2 h-4 w-4" />
                  返回首页
                </Button>
                <Button
                  className="flex-1 bg-violet-600 hover:bg-violet-700"
                  onClick={() => router.push("/learn")}
                >
                  <RotateCcw className="mr-2 h-4 w-4" />
                  继续学习
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Footer */}
        <footer className="mt-8 border-t border-violet-200 bg-white">
          <div className="px-6 py-4">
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

  return (
    <div className="min-h-screen bg-gradient-to-b from-violet-50 to-white py-8 px-4">
      <div className="max-w-2xl mx-auto">
        {/* Header with progress */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-violet-600" />
              <span className="font-semibold text-slate-900">复习挑战</span>
            </div>
            <span className="text-sm text-slate-600">
              {currentIndex + 1} / {words.length}
            </span>
          </div>
          <Progress value={((currentIndex + 1) / words.length) * 100} className="h-2" />
        </div>

        {/* Question Card */}
        <Card className="border-violet-200 mb-6">
          <CardContent className="pt-8 pb-6">
            <div className="text-center mb-6">
              <div className="text-6xl font-bold text-slate-900 mb-4">
                {currentWord.word.character}
              </div>
              {currentWord.word.examples && (
                <div className="inline-block px-4 py-2 bg-amber-50 rounded-lg">
                  <p className="text-sm text-amber-800">{currentWord.word.examples}</p>
                </div>
              )}
            </div>

            <p className="text-center text-slate-600 mb-6">请选择正确的粤语拼音</p>

            <div className="grid grid-cols-1 gap-3">
              {currentWord.options.map((option) => (
                <Button
                  key={option}
                  variant="outline"
                  className={`h-14 text-lg font-medium ${getButtonClass(option)}`}
                  onClick={() => handleAnswer(option)}
                >
                  {option}
                </Button>
              ))}
            </div>

            {showResult && (
              <div className="mt-6 text-center">
                {isCorrect ? (
                  <div className="flex items-center justify-center gap-2 text-emerald-600">
                    <Check className="h-5 w-5" />
                    <span className="font-medium">正确！</span>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <div className="flex items-center justify-center gap-2 text-red-600">
                      <X className="h-5 w-5" />
                      <span className="font-medium">错误</span>
                    </div>
                    <p className="text-sm text-slate-600">
                      正确答案是 <span className="font-medium">{correctAnswer}</span>
                    </p>
                  </div>
                )}

                {currentIndex < words.length - 1 ? (
                  <Button
                    className="mt-4 bg-violet-600 hover:bg-violet-700"
                    onClick={handleNext}
                  >
                    下一题
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                ) : (
                  <Button
                    className="mt-4 bg-violet-600 hover:bg-violet-700"
                    onClick={() => setCurrentIndex(words.length)}
                  >
                    查看结果
                  </Button>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Info */}
        <p className="text-center text-sm text-slate-500">
          答错的词汇将重置为待学习状态
        </p>
      </div>

      {/* Footer */}
      <footer className="mt-8 border-t border-violet-200 bg-white">
        <div className="px-6 py-4">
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

export default function ReviewPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gradient-to-b from-violet-50 to-white flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-violet-600" />
      </div>
    }>
      <ReviewContent />
    </Suspense>
  );
}
