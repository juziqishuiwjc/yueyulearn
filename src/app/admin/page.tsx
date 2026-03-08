"use client";

import { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import {
  Search,
  Plus,
  Edit,
  Trash2,
  Home,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Save,
  X,
  RotateCcw,
  RotateCw,
  Undo2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Word } from "@prisma/client";

type WordFormData = {
  character: string;
  jyutping: string;
  homophones: string;
  collocations: string;
  examples: string;
  rank: string;
};

const STATUS_OPTIONS = [
  { label: "全部", value: "" },
  { label: "待学习", value: "NEW" },
  { label: "学习中", value: "LEARNING" },
  { label: "已掌握", value: "MASTERED" },
];

function AdminContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // 从 URL 获取参数
  const query = searchParams.get("query") || "";
  const status = searchParams.get("status") as "NEW" | "LEARNING" | "MASTERED" | null;
  const page = parseInt(searchParams.get("page") || "1", 10);

  const [words, setWords] = useState<Word[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(page);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [jumpPage, setJumpPage] = useState("");
  const [isResettingAll, setIsResettingAll] = useState(false);

  // Dialog state
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [dialogMode, setDialogMode] = useState<"create" | "edit">("create");
  const [editingWord, setEditingWord] = useState<Word | null>(null);
  const [formData, setFormData] = useState<WordFormData>({
    character: "",
    jyutping: "",
    homophones: "",
    collocations: "",
    examples: "",
    rank: "",
  });

  // 更新 URL 参数
  const updateSearchParams = (newParams: Record<string, string | number | null>) => {
    const params = new URLSearchParams(searchParams.toString());

    Object.entries(newParams).forEach(([key, value]) => {
      if (value === null || value === "") {
        params.delete(key);
      } else {
        params.set(key, String(value));
      }
    });

    const newUrl = `${pathname}?${params.toString()}`;
    router.push(newUrl);
  };

  // 加载数据
  const loadWords = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (query) params.set("query", query);
      if (status) params.set("status", status);
      params.set("page", String(currentPage));

      const response = await fetch(`/api/words?${params}`);
      const data = await response.json();

      setWords(data.words);
      setTotal(data.total);
      setCurrentPage(data.page);
      setTotalPages(data.totalPages);
    } catch (error) {
      console.error("Error loading words:", error);
    } finally {
      setIsLoading(false);
    }
  };

  // 初始加载
  useEffect(() => {
    loadWords();
  }, [query, status, currentPage]);

  // 状态筛选变化
  const handleStatusChange = (newStatus: string) => {
    updateSearchParams({
      query,
      status: newStatus || null,
      page: 1,
    });
    setCurrentPage(1);
  };

  // 重置筛选
  const handleReset = () => {
    updateSearchParams({ query: null, status: null, page: 1 });
    setCurrentPage(1);
  };

  // 分页处理
  const handlePageChange = (newPage: number) => {
    updateSearchParams({ query, status, page: newPage });
    setCurrentPage(newPage);
  };

  // 跳转页码
  const handleJumpToPage = () => {
    const pageNum = parseInt(jumpPage, 10);
    if (isNaN(pageNum) || pageNum < 1 || pageNum > totalPages) {
      alert(`请输入 1 到 ${totalPages} 之间的页码`);
      return;
    }
    handlePageChange(pageNum);
    setJumpPage("");
  };

  // 打开新增对话框
  const handleCreate = () => {
    setDialogMode("create");
    setFormData({
      character: "",
      jyutping: "",
      homophones: "",
      collocations: "",
      examples: "",
      rank: "",
    });
    setIsDialogOpen(true);
  };

  // 打开编辑对话框
  const handleEdit = (word: Word) => {
    setDialogMode("edit");
    setEditingWord(word);
    setFormData({
      character: word.character,
      jyutping: word.jyutping,
      homophones: word.homophones || "",
      collocations: word.collocations || "",
      examples: word.examples || "",
      rank: word.rank?.toString() || "",
    });
    setIsDialogOpen(true);
  };

  // 删除词汇
  const handleDelete = async (id: number) => {
    if (!confirm("确定要删除这个词汇吗？")) return;

    try {
      await fetch(`/api/words/${id}`, { method: "DELETE" });
      loadWords();
    } catch (error) {
      console.error("Error deleting word:", error);
    }
  };

  // 重置单个词汇状态
  const handleResetWord = async (id: number) => {
    if (!confirm("确定要重置这个词汇的状态为「待学习」吗？")) return;

    try {
      await fetch("/api/words/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, type: "single" }),
      });
      loadWords();
    } catch (error) {
      console.error("Error resetting word:", error);
    }
  };

  // 批量重置所有已掌握词汇
  const handleResetAllMastered = async () => {
    if (!confirm("确定要将所有「已掌握」的词汇重置为「待学习」吗？此操作不可撤销！")) return;

    setIsResettingAll(true);
    try {
      const response = await fetch("/api/words/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "all" }),
      });
      const data = await response.json();
      alert(`已重置 ${data.count} 个词汇为「待学习」状态`);
      loadWords();
    } catch (error) {
      console.error("Error resetting all:", error);
    } finally {
      setIsResettingAll(false);
    }
  };

  // 表单提交
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const payload = {
        character: formData.character,
        jyutping: formData.jyutping,
        homophones: formData.homophones || undefined,
        collocations: formData.collocations || undefined,
        examples: formData.examples || undefined,
        rank: formData.rank ? parseInt(formData.rank, 10) : undefined,
      };

      if (dialogMode === "create") {
        await fetch("/api/words", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      } else {
        await fetch(`/api/words/${editingWord!.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }

      setIsDialogOpen(false);
      loadWords();
    } catch (error) {
      console.error("Error submitting form:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  // 生成分页按钮
  const renderPaginationButtons = () => {
    const buttons = [];
    const maxButtons = 7;
    const delta = Math.floor(maxButtons / 2);

    let startPage = Math.max(1, currentPage - delta);
    let endPage = Math.min(totalPages, startPage + maxButtons - 1);

    if (endPage - startPage + 1 < maxButtons) {
      startPage = Math.max(1, endPage - maxButtons + 1);
    }

    // 第一页
    if (startPage > 1) {
      buttons.push(
        <button
          key={1}
          onClick={() => handlePageChange(1)}
          className="h-9 w-9 rounded-md border border-slate-200 text-sm hover:bg-slate-50"
        >
          1
        </button>
      );
      if (startPage > 2) {
        buttons.push(
          <span key="start-ellipsis" className="flex h-9 items-center text-slate-400">
            ...
          </span>
        );
      }
    }

    // 中间页码
    for (let i = startPage; i <= endPage; i++) {
      buttons.push(
        <button
          key={i}
          onClick={() => handlePageChange(i)}
          className={`h-9 w-9 rounded-md border text-sm transition-colors ${
            currentPage === i
              ? "border-slate-900 bg-slate-900 text-white"
              : "border-slate-200 hover:bg-slate-50"
          }`}
        >
          {i}
        </button>
      );
    }

    // 最后一页
    if (endPage < totalPages) {
      if (endPage < totalPages - 1) {
        buttons.push(
          <span key="end-ellipsis" className="flex h-9 items-center text-slate-400">
            ...
          </span>
        );
      }
      buttons.push(
        <button
          key={totalPages}
          onClick={() => handlePageChange(totalPages)}
          className="h-9 w-9 rounded-md border border-slate-200 text-sm hover:bg-slate-50"
        >
          {totalPages}
        </button>
      );
    }

    return buttons;
  };

  // 统计已掌握数量
  const masteredCount = words.filter((w) => w.status === "MASTERED").length;

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white/80 backdrop-blur-sm">
        <div className="mx-auto max-w-6xl px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-slate-900">
                词库管理
              </h1>
              <p className="text-sm text-slate-500">
                共 {total} 条词汇
                {status && ` · 已筛选: ${STATUS_OPTIONS.find(s => s.value === status)?.label}`}
                {masteredCount > 0 && (
                  <span className="ml-2 text-emerald-600">
                    (当前页已掌握 {masteredCount} 个)
                  </span>
                )}
              </p>
            </div>
            <Link
              href="/"
              className="flex items-center text-sm text-slate-600 transition-colors hover:text-slate-900"
            >
              <Home className="mr-2 h-4 w-4" />
              返回首页
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-6 py-8">
        {/* Search and Filters */}
        <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-col gap-4 sm:flex-row sm:items-center">
            {/* 搜索框 */}
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                type="text"
                placeholder="搜索汉字或粤拼..."
                defaultValue={query}
                onKeyPress={(e) => {
                  if (e.key === "Enter") {
                    const value = (e.target as HTMLInputElement).value;
                    updateSearchParams({ query: value, status, page: 1 });
                    setCurrentPage(1);
                  }
                }}
                className="pl-10"
              />
            </div>

            {/* 状态筛选 */}
            <select
              value={status || ""}
              onChange={(e) => handleStatusChange(e.target.value)}
              className="h-10 rounded-md border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>

            {/* 重置筛选按钮 */}
            {(query || status) && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleReset}
                className="h-10"
              >
                <RotateCcw className="mr-2 h-4 w-4" />
                重置筛选
              </Button>
            )}
          </div>

          {/* 操作按钮组 */}
          <div className="flex gap-2">
            {/* 批量重置按钮 */}
            <Button
              variant="destructive"
              size="sm"
              onClick={handleResetAllMastered}
              disabled={isResettingAll}
              className="gap-2"
            >
              {isResettingAll ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <Undo2 className="h-4 w-4" />
                  清空已掌握
                </>
              )}
            </Button>

            {/* 新增按钮 */}
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <Button onClick={handleCreate} className="gap-2">
                <Plus className="h-4 w-4" />
                新增词汇
              </Button>
              <DialogContent className="max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>
                    {dialogMode === "create" ? "新增词汇" : "编辑词汇"}
                  </DialogTitle>
                  <DialogDescription>
                    {dialogMode === "create"
                      ? "添加一个新的粤语词汇到词库"
                      : "修改词汇信息"}
                  </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="character">
                        汉字 <span className="text-red-500">*</span>
                      </Label>
                      <Input
                        id="character"
                        value={formData.character}
                        onChange={(e) =>
                          setFormData({ ...formData, character: e.target.value })
                        }
                        required
                        placeholder="如：你"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="jyutping">
                        粤拼 <span className="text-red-500">*</span>
                      </Label>
                      <Input
                        id="jyutping"
                        value={formData.jyutping}
                        onChange={(e) =>
                          setFormData({ ...formData, jyutping: e.target.value })
                        }
                        required
                        placeholder="如：nei5"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="rank">排名</Label>
                    <Input
                      id="rank"
                      type="number"
                      value={formData.rank}
                      onChange={(e) =>
                        setFormData({ ...formData, rank: e.target.value })
                      }
                      placeholder="如：1"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="homophones">同音字</Label>
                    <Input
                      id="homophones"
                      value={formData.homophones}
                      onChange={(e) =>
                        setFormData({ ...formData, homophones: e.target.value })
                      }
                      placeholder="同音的字（可选）"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="collocations">配搭点</Label>
                    <Input
                      id="collocations"
                      value={formData.collocations}
                      onChange={(e) =>
                        setFormData({ ...formData, collocations: e.target.value })
                      }
                      placeholder="可以搭配的字（可选）"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="examples">词例</Label>
                    <Input
                      id="examples"
                      value={formData.examples}
                      onChange={(e) =>
                        setFormData({ ...formData, examples: e.target.value })
                      }
                      placeholder="词语或例句（可选）"
                    />
                  </div>

                  <div className="flex justify-end gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsDialogOpen(false)}
                    >
                      <X className="mr-2 h-4 w-4" />
                      取消
                    </Button>
                    <Button type="submit" disabled={isSubmitting}>
                      {isSubmitting ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          保存中...
                        </>
                      ) : (
                        <>
                          <Save className="mr-2 h-4 w-4" />
                          保存
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Table */}
        <div className="rounded-lg border border-slate-200 bg-white shadow-sm">
          <Table>
            <TableHeader>
              <TableRow className="border-slate-200 hover:bg-slate-50">
                <TableHead className="w-20">汉字</TableHead>
                <TableHead>粤拼</TableHead>
                <TableHead className="hidden sm:table-cell">同音字</TableHead>
                <TableHead className="hidden md:table-cell">配搭点</TableHead>
                <TableHead className="hidden md:table-cell">词例</TableHead>
                <TableHead className="w-24 text-center">排名</TableHead>
                <TableHead className="w-40 text-right">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={8} className="h-32 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
                      <p className="mt-2 text-sm text-slate-500">加载中...</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : words.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="h-32 text-center text-slate-500">
                    {query || status ? "没有找到匹配的词汇" : "暂无数据"}
                  </TableCell>
                </TableRow>
              ) : (
                words.map((word) => (
                  <TableRow key={word.id} className="hover:bg-slate-50">
                    <TableCell className="font-medium text-slate-900">
                      {word.character}
                    </TableCell>
                    <TableCell className="text-blue-600">
                      {word.jyutping}
                    </TableCell>
                    <TableCell className="hidden sm:table-cell text-slate-600">
                      {word.homophones || "-"}
                    </TableCell>
                    <TableCell className="hidden md:table-cell text-slate-600">
                      {word.collocations || "-"}
                    </TableCell>
                    <TableCell className="hidden md:table-cell text-slate-600">
                      {word.examples || "-"}
                    </TableCell>
                    <TableCell className="text-center text-slate-600">
                      #{word.rank || "-"}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        {/* 重置按钮 - 仅对已掌握词汇显示 */}
                        {word.status === "MASTERED" && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleResetWord(word.id)}
                            className="h-8 px-2 text-amber-600 hover:text-amber-700 hover:bg-amber-50"
                            title="重置为待学习"
                          >
                            <RotateCw className="h-4 w-4" />
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEdit(word)}
                          className="h-8 px-2"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(word.id)}
                          className="h-8 px-2 text-red-500 hover:text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-500">
              第 {currentPage} / {totalPages} 页，共 {total} 条
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
                className="h-9"
              >
                <ChevronLeft className="h-4 w-4" />
                上一页
              </Button>

              <div className="flex gap-1">{renderPaginationButtons()}</div>

              <Button
                variant="outline"
                size="sm"
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
                className="h-9"
              >
                下一页
                <ChevronRight className="h-4 w-4" />
              </Button>

              {/* 跳转页码 */}
              <div className="ml-4 flex items-center gap-2">
                <Input
                  type="number"
                  placeholder="页码"
                  value={jumpPage}
                  onChange={(e) => setJumpPage(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === "Enter") handleJumpToPage();
                  }}
                  className="h-9 w-16 text-center"
                  min={1}
                  max={totalPages}
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleJumpToPage}
                  className="h-9"
                >
                  跳转
                </Button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-6 py-4">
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

export default function AdminPage() {
  return (
    <Suspense fallback={
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-slate-50 to-white">
        <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
      </div>
    }>
      <AdminContent />
    </Suspense>
  );
}
