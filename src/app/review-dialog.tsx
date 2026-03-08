"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface ReviewDialogProps {
  masteredCount: number;
}

export function ReviewDialog({ masteredCount }: ReviewDialogProps) {
  const [open, setOpen] = useState(false);
  const [count, setCount] = useState("20");
  const router = useRouter();

  const handleStartReview = () => {
    const num = Math.min(Math.max(1, parseInt(count) || 20), masteredCount);
    setOpen(false);
    router.push(`/review?count=${num}`);
  };

  return (
    <>
      <Button
        variant="outline"
        className="h-16 w-full border-2 border-violet-200 text-lg font-medium text-violet-700 hover:bg-violet-50 hover:text-violet-900 hover:border-violet-300"
        onClick={() => setOpen(true)}
        disabled={masteredCount === 0}
      >
        <Trophy className="mr-2 h-5 w-5" />
        复习挑战
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-violet-600" />
              复习挑战
            </DialogTitle>
            <DialogDescription>
              测试你已掌握的 {masteredCount} 个词汇，答错将重置为待学习状态。
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center gap-4 py-4">
            <Label htmlFor="count" className="text-right whitespace-nowrap">
              复习数量
            </Label>
            <Input
              id="count"
              type="number"
              min="1"
              max={masteredCount}
              value={count}
              onChange={(e) => setCount(e.target.value)}
              className="flex-1"
            />
            <span className="text-sm text-slate-500 whitespace-nowrap">
              / {masteredCount}
            </span>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setOpen(false)}
            >
              取消
            </Button>
            <Button
              className="bg-violet-600 hover:bg-violet-700 text-white"
              onClick={handleStartReview}
              disabled={masteredCount === 0}
            >
              开始挑战
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
