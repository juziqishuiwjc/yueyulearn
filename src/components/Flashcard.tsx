"use client";

import { useState } from "react";
import { Volume2, RotateCw } from "lucide-react";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { Word } from "@prisma/client";

interface FlashcardProps {
  word: Word;
  onNext: () => void;
}

export function Flashcard({ word, onNext }: FlashcardProps) {
  const [isFlipped, setIsFlipped] = useState(false);

  const handleCardClick = () => {
    setIsFlipped(!isFlipped);
  };

  const handleKnow = async (status: "LEARNING" | "MASTERED") => {
    await fetch("/api/word/update", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: word.id, status }),
    });
    setIsFlipped(false);
    onNext();
  };

  return (
    <div className="flex h-full flex-col items-center justify-center p-4">
      {/* 进度指示 */}
      <div className="mb-6 text-center">
        <p className="text-sm text-slate-500">
          排名 #{word.rank || "N/A"} · 频率 {word.frequency?.toLocaleString() || "N/A"}
        </p>
      </div>

      {/* 卡片容器 */}
      <div className="relative w-full max-w-lg cursor-pointer" onClick={handleCardClick}>
        <Card
          className={`relative h-96 w-full transition-all duration-500 ${
            isFlipped ? "shadow-2xl shadow-slate-300" : "shadow-xl shadow-slate-200"
          }`}
        >
          <CardContent className="flex h-full flex-col items-center justify-center p-8">
            {!isFlipped ? (
              // 正面
              <div className="flex flex-col items-center">
                <div className="text-9xl font-bold text-slate-900">
                  {word.character}
                </div>
                <p className="mt-6 flex items-center text-sm text-slate-400">
                  <RotateCw className="mr-2 h-4 w-4" />
                  点击卡片查看发音和词例
                </p>
              </div>
            ) : (
              // 背面
              <div className="flex w-full flex-col items-center">
                {/* 汉字 */}
                <div className="text-5xl font-bold text-slate-900">
                  {word.character}
                </div>

                {/* 粤拼 */}
                <div className="mt-4 flex items-center space-x-2">
                  <Volume2 className="h-5 w-5 text-slate-400" />
                  <p className="text-2xl font-semibold text-blue-600">
                    {word.jyutping}
                  </p>
                </div>

                {/* 详细信息 */}
                <div className="mt-6 w-full space-y-3 text-left">
                  {word.homophones && (
                    <div className="rounded-lg bg-slate-50 p-3">
                      <p className="text-xs font-medium text-slate-500">同音字</p>
                      <p className="mt-1 break-words text-sm text-slate-700">
                        {word.homophones}
                      </p>
                    </div>
                  )}

                  {word.collocations && (
                    <div className="rounded-lg bg-slate-50 p-3">
                      <p className="text-xs font-medium text-slate-500">配搭点</p>
                      <p className="mt-1 break-words text-sm text-slate-700">
                        {word.collocations}
                      </p>
                    </div>
                  )}

                  {word.examples && (
                    <div className="rounded-lg bg-slate-50 p-3">
                      <p className="text-xs font-medium text-slate-500">词例</p>
                      <p className="mt-1 break-words text-sm text-slate-700">
                        {word.examples}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* 操作按钮 - 背面显示 */}
      {isFlipped && (
        <div className="mt-8 grid w-full max-w-lg grid-cols-3 gap-3">
          <Button
            variant="outline"
            className="h-14 border-red-200 bg-red-50 text-red-700 hover:bg-red-100 hover:text-red-800"
            onClick={() => handleKnow("LEARNING")}
          >
            🔴 不认识
          </Button>
          <Button
            variant="outline"
            className="h-14 border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100 hover:text-amber-800"
            onClick={() => handleKnow("LEARNING")}
          >
            🟡 模糊
          </Button>
          <Button
            variant="outline"
            className="h-14 border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 hover:text-emerald-800"
            onClick={() => handleKnow("MASTERED")}
          >
            🟢 认识
          </Button>
        </div>
      )}

      {/* 返回首页链接 */}
      <div className="mt-8">
        <a
          href="/"
          className="text-sm text-slate-400 transition-colors hover:text-slate-600"
        >
          返回首页
        </a>
      </div>
    </div>
  );
}
