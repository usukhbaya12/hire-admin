"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import ReviewModal from "./modals/Review";
import { REVIEW } from "./SupplierDashboard";
import { reopenAssessment, reviewAssessment, submitAssessment } from "@/app/api/constant";
import { toast } from "sonner";
import {
  ChartSquareLineDuotone,
  CheckCircleBoldDuotone,
  EyeBoldDuotone,
  ListCheckLineDuotone,
  MagniferLineDuotone,
  SortFromTopToBottomLineDuotone,
  FilterLineDuotone,
  DocumentTextLineDuotone,
  NotesBoldDuotone,
  TestTubeMinimalisticLineDuotone,
  TrashBin2BoldDuotone,
  CalendarLineDuotone,
  DocumentAddLineDuotone,
  UserLineDuotone,
  SmileCircleBoldDuotone,
  ChatRoundLineBoldDuotone,
  ChatRoundLineDuotone,
  Dialog2LineDuotone,
  CopyBoldDuotone,
  DownloadMinimalisticLineDuotone,
  UploadMinimalisticLineDuotone,
} from "solar-icons";
import {
  getAssessmentsNew,
  createAssessment,
  updateAssessmentById,
  deleteAssessmentById,
  copyAssessment,
  getAssessmentCategory,
} from "@/app/api/assessment";
import { Button } from "./ui/button";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
  SelectGroup,
  SelectLabel,
} from "./ui/select";
import { InputGroup, InputGroupAddon, InputGroupInput } from "./ui/input-group";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuPortal,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { MoreIcon } from "./Icons";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "./ui/pagination";

import NewAssessment from "./modals/New";
import InfoModal from "./modals/Info";
import OkModal from "./modals/Ok";
import ImportAssessmentModal from "./modals/ImportAssessment";
import { CommentOutlined } from "@ant-design/icons";
import { MessageCircleMore } from "lucide-react";

// "Хувилах" — core-ийн шинэ хуулбарлалт (бүх агуулга, нэг transaction, "Архив" төлөвтэй).
const SHOW_DUPLICATE_ACTION = true;
// "Устгах" — зөвхөн super admin (role 10)-д харагдана (core ч мөн зөвхөн super admin-ыг зөвшөөрнө).
const SUPER_ADMIN_ROLE = 10;

const BUNDLE_FORMAT = "hire-assessment-bundle";
const EMPTY_IMPORT = { open: false, preview: null, text: null, loading: false };

const ASSESSMENT_TYPE = {
  TEST: 10,
  SURVEY: 20,
};

const STATUS = {
  OPEN: 10,
  ARCHIVED: 20,
  FEATURED: 30,
};

// Зөвхөн тухайн байгууллагад зориулсан (нийтийн жагсаалтад харагдахгүй)
const ASSESSMENT_STATUS_ONLY = 40;

const typeOptions = [
  { value: "", label: "Бүх төрөл" },
  { value: String(ASSESSMENT_TYPE.SURVEY), label: "Үнэлгээ" },
  { value: String(ASSESSMENT_TYPE.TEST), label: "Зөв хариулттай тест" },
];

const statusOptions = [
  { value: "", label: "Бүх төлөв" },
  { value: String(STATUS.OPEN), label: "Нээлттэй" },
  { value: String(STATUS.ARCHIVED), label: "Архив" },
  { value: String(STATUS.FEATURED), label: "Онцлох" },
  { value: String(ASSESSMENT_STATUS_ONLY), label: "Байгууллагын" },
];

const sortOptions = [
  { value: "createdAt_DESC", label: "Сүүлд нэмсэн" },
  { value: "createdAt_ASC", label: "Эхэнд нэмсэн" },
  { value: "updatedAt_DESC", label: "Сүүлд шинэчилсэн" },
  { value: "updatedAt_ASC", label: "Эхэнд шинэчилсэн" },
  { value: "name_ASC", label: "Нэр A-Я" },
  { value: "name_DESC", label: "Нэр Я-A" },
  { value: "price_DESC", label: "Өндөр үнэтэй" },
  { value: "price_ASC", label: "Хямд үнэтэй" },
  { value: "count_DESC", label: "Их өгсөн" },
  { value: "count_ASC", label: "Бага өгсөн" },
];

function getTypeMeta(type) {
  if (type === ASSESSMENT_TYPE.TEST) {
    return {
      label: "Тест",
      icon: <ListCheckLineDuotone width={18} />,
      chipClass: "bg-violet-50 text-violet-700 border-violet-200",
    };
  }

  return {
    label: "Үнэлгээ",
    icon: <ChartSquareLineDuotone width={18} />,
    chipClass: "bg-orange-50 text-orange-700 border-orange-200",
  };
}

function getStatusMeta(status) {
  switch (status) {
    case STATUS.OPEN:
      return {
        label: "Нээлттэй",
        className: "bg-emerald-50 text-emerald-700 border-emerald-200",
      };
    case STATUS.ARCHIVED:
      return {
        label: "Архив",
        className: "bg-slate-100 text-slate-800 border-slate-200",
      };
    case STATUS.FEATURED:
      return {
        label: "Онцлох",
        className: "bg-amber-50 text-amber-700 border-amber-200",
      };
    case ASSESSMENT_STATUS_ONLY:
      return {
        label: "Байгууллагын",
        className: "bg-sky-50 text-sky-700 border-sky-200",
      };
    default:
      return {
        label: "Тодорхойгүй",
        className: "bg-slate-100 text-slate-800 border-slate-200",
      };
  }
}

function cn(...classes) {
  return classes.filter(Boolean).join(" ");
}

function FilterSelect({
  value,
  onChange,
  options,
  icon,
  placeholder = "Эрэмбэлэх",
  subOptions = [],
}) {
  return (
    <div className="group relative">
      <label className="bg-background text-foreground absolute top-0 left-2 z-10 block -translate-y-1/2 px-1 text-xs font-medium group-has-disabled:opacity-50">
        {placeholder}
      </label>
      <Select
        value={value || "all"}
        onValueChange={(val) => onChange(val === "all" ? "" : val)}
      >
        <SelectTrigger>
          {icon}
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>

        <SelectContent>
          <SelectGroup>
            <SelectLabel>{placeholder}</SelectLabel>
            {options.map((item, index) => (
              <SelectItem
                key={item.value + index || "all"}
                value={item.value || "all"}
              >
                {item.label}
              </SelectItem>
            ))}
          </SelectGroup>
          {subOptions.length > 0 && (
            <SelectGroup>
              <SelectLabel>Дэд ангилал</SelectLabel>

              {subOptions.map((item, index) => (
                <SelectItem
                  key={`sub-${item.value}-${index}`}
                  value={item.value}
                >
                  {item.label}
                </SelectItem>
              ))}
            </SelectGroup>
          )}
        </SelectContent>
      </Select>
    </div>
  );
}

function SearchInput({ value, onChange }) {
  return (
    <div className="group relative">
      <label className="bg-background text-foreground absolute top-0 left-2 z-10 block -translate-y-1/2 px-1 text-xs font-medium group-has-disabled:opacity-50">
        Тест
      </label>
      <InputGroup>
        <InputGroupAddon>
          <MagniferLineDuotone />
        </InputGroupAddon>
        <InputGroupInput
          value={value}
          onChange={onChange}
          placeholder="Нэрээр хайх"
        />
      </InputGroup>
    </div>
  );
}

function SkeletonRow() {
  return (
    <div className="grid animate-pulse grid-cols-26 gap-4 border-t border-slate-100 px-5 py-4">
      <div className="col-span-9 h-4 rounded bg-slate-200" />
      <div className="col-span-4 h-4 rounded bg-slate-200" />
      <div className="col-span-2 h-4 rounded bg-slate-200" />
      <div className="col-span-2 h-4 rounded bg-slate-200" />
      <div className="col-span-2 h-4 rounded bg-slate-200" />
      <div className="col-span-3 h-4 rounded bg-slate-200" />
      <div className="col-span-3 h-4 rounded bg-slate-200" />
      <div className="col-span-1 h-4 rounded bg-slate-200" />
    </div>
  );
}

function EmptyState({ onReset }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-600">
        <DocumentTextLineDuotone width={24} />
      </div>
      <h3 className="mt-4 text-lg font-semibold text-slate-900">
        Илэрц олдсонгүй
      </h3>
      <p className="mt-1 text-slate-600">
        Хайлтын үг эсвэл шүүлтүүрээ өөрчлөөд дахин оролдоно уу.
      </p>
      <Button onClick={onReset} variant="secondary" className="mt-5">
        <FilterLineDuotone width={18} />
        Цэвэрлэх
      </Button>
    </div>
  );
}

function getPaginationItems(current, total) {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  if (current <= 3) {
    return [1, 2, 3, 4, "ellipsis", total];
  }

  if (current >= total - 2) {
    return [1, "ellipsis", total - 3, total - 2, total - 1, total];
  }

  return [1, "ellipsis", current - 1, current, current + 1, "ellipsis", total];
}

export default function TestsPageClient({
  initialData,
  initialCategories = [],
}) {
  const router = useRouter();
  const abortRef = useRef(null);

  const [rows, setRows] = useState(initialData?.data || []);
  const [pagination, setPagination] = useState(
    initialData?.pagination || {
      page: 1,
      limit: 10,
      total: 0,
      totalPages: 0,
    },
  );
  const [tableLoading, setTableLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [activeRowId, setActiveRowId] = useState(null);

  const [categories, setCategories] = useState(initialCategories);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [deleteModal, setDeleteModal] = useState({ open: false, record: null });
  const [importState, setImportState] = useState(EMPTY_IMPORT);
  const { data: session } = useSession();
  const isSuperAdmin = session?.user?.role === SUPER_ADMIN_ROLE;
  // v1.5.0 №7: тест нийлүүлэгч — зөвхөн өөрийн тестүүд; төлөв, экспорт admin-д.
  const isSupplier = session?.user?.role === 60;
  // Prod-д нийлүүлэгч зөвхөн харна (засах нь нийлүүлэгчийн орчинд) — core ч 403 өгнө.
  const supplierReadOnly = isSupplier && !session?.user?.supplierEnv;
  const RowLink = supplierReadOnly ? "div" : Link;
  const [review, setReview] = useState(null); // { item, approve }
  const importInputRef = useRef(null);
  // «Prod-д шинэчлэх»: файл сонгох үед аль тестийг шинэчлэхийг санана (null = шинэ тест оруулах).
  const updateTargetRef = useRef(null);
  const [featuredLimitModal, setFeaturedLimitModal] = useState({ open: false });
  const [featuredCount, setFeaturedCount] = useState(
    initialData?.meta?.featured ?? 0,
  );

  const [searchText, setSearchText] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const [type, setType] = useState("");
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");
  const [sortValue, setSortValue] = useState("createdAt_DESC");
  const [createdUserOptions, setCreatedUserOptions] = useState(
    initialData?.meta?.createdUsers || [],
  );
  const [createdUser, setCreatedUser] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchText.trim());
    }, 350);

    return () => clearTimeout(timer);
  }, [searchText]);

  const mainCategoryOptions = useMemo(
    () => [
      { value: "", label: "Бүх ангилал" },
      ...categories
        .filter((item) => !item.parent)
        .map((item) => ({
          value: String(item.id),
          label: item.name,
        })),
    ],
    [categories],
  );

  const subCategoryOptions = useMemo(
    () =>
      categories
        .filter((item) => !item.parent)
        .flatMap((item) =>
          (item.subcategories || []).map((sub) => ({
            value: String(sub.id),
            label: sub.name,
          })),
        ),
    [categories],
  );

  const fetchData = useCallback(
    async ({
      page = pagination.page,
      limit = pagination.limit,
      search = debouncedSearch,
      nextType = type,
      nextCreatedUser = createdUser,
      nextStatus = status,
      nextCategory = category,
      nextSort = sortValue,
    } = {}) => {
      try {
        setTableLoading(true);

        if (abortRef.current) {
          abortRef.current.abort();
        }

        const controller = new AbortController();
        abortRef.current = controller;

        const [sortBy, sortDir] = nextSort.split("_");

        const res = await getAssessmentsNew({
          page,
          limit,
          name: search || undefined,
          type: nextType || undefined,
          createdUser: nextCreatedUser || undefined,
          status: nextStatus || undefined,
          category: nextCategory || undefined,
          sortBy,
          sortDir,
        });

        if (!res?.success) {
          throw new Error(res?.message || "Алдаа гарлаа");
        }

        setRows(res.data?.data || []);
        setPagination(
          res.data?.pagination || {
            page,
            limit,
            total: 0,
            totalPages: 0,
          },
        );
        setFeaturedCount(res.data?.meta?.featured ?? 0);
        setCreatedUserOptions(res.data?.meta?.createdUsers || []);
      } catch (error) {
        if (error?.name !== "AbortError") {
          console.error(error);

          toast.error(error?.message || "Мэдээлэл дуудах үед алдаа гарлаа.");
        }
      } finally {
        setTableLoading(false);
      }
    },
    [
      pagination.page,
      pagination.limit,
      debouncedSearch,
      type,
      createdUser,
      status,
      category,
      sortValue,
      toast,
    ],
  );

  useEffect(() => {
    fetchData({
      page: 1,
      limit: pagination.limit,
    });
  }, [debouncedSearch, type, createdUser, status, category, sortValue]);

  const refreshCategories = useCallback(async () => {
    try {
      const categoriesRes = await getAssessmentCategory();
      if (categoriesRes?.success) {
        setCategories(categoriesRes.data || []);
      } else {
        toast.error(categoriesRes?.message || "Мэдээлэл дуудах үед алдаа гарлаа.");
      }
    } catch (error) {
      console.error(error);
      toast.error(error?.message || "Мэдээлэл дуудах үед алдаа гарлаа.");
    }
  }, [toast]);

  const handleCreateAssessment = useCallback(
    async (formData) => {
      try {
        setActionLoading(true);

        const answerCategories = (formData.categories || []).map(
          (categoryName) => ({
            name: categoryName,
            description: "",
          }),
        );

        const response = await createAssessment({
          category: formData.assessmentCategory,
          name: formData.testName,
          description: "",
          usage: "",
          measure: "",
          questionCount: 0,
          price: 0,
          duration: 0,
          type: formData.type,
          answerCategories,
          status: formData.orgOnly ? ASSESSMENT_STATUS_ONLY : STATUS.ARCHIVED,
          owner: formData.owner || undefined,
        });

        if (response?.success && response?.data?.id) {
          toast.success("Тест амжилттай үүссэн.");
          setIsModalOpen(false);
          await refreshCategories();
          router.push(`/test/${response.data.id}`);
        } else {
          toast.error(response?.message || "Тест үүсгэхэд алдаа гарлаа.");
        }
      } catch (error) {
        console.error(error);
        toast.error("Сервертэй холбогдоход алдаа гарлаа.");
      } finally {
        setActionLoading(false);
      }
    },
    [toast, refreshCategories, router],
  );

  const handleStatusChange = useCallback(
    async (item, newStatus) => {
      if (!item?.id || item.status === newStatus) return;

      if (
        newStatus === STATUS.FEATURED &&
        item.status !== STATUS.FEATURED &&
        featuredCount >= 3
      ) {
        setFeaturedLimitModal({ open: true });
        return;
      }

      const prevRows = rows;
      const prevFeaturedCount = featuredCount;
      const activeStatusFilter = status;

      try {
        setActionLoading(true);
        setActiveRowId(item.id);

        setRows((current) =>
          current.map((row) =>
            row.id === item.id ? { ...row, status: newStatus } : row,
          ),
        );

        if (newStatus === STATUS.FEATURED && item.status !== STATUS.FEATURED) {
          setFeaturedCount((prev) => prev + 1);
        } else if (
          item.status === STATUS.FEATURED &&
          newStatus !== STATUS.FEATURED
        ) {
          setFeaturedCount((prev) => Math.max(0, prev - 1));
        }

        const response = await updateAssessmentById(item.id, {
          status: newStatus,
        });

        if (!response?.success) {
          setRows(prevRows);
          setFeaturedCount(prevFeaturedCount);
          toast.error(response?.message || "Төлөв өөрчлөхөд алдаа гарлаа.");
          return;
        }

        if (
          activeStatusFilter &&
          String(newStatus) !== String(activeStatusFilter)
        ) {
          setRows((current) => current.filter((row) => row.id !== item.id));
          setPagination((prev) => ({
            ...prev,
            total: Math.max(0, prev.total - 1),
          }));
        }

        toast.success("Төлөв амжилттай өөрчлөгдлөө.");
      } catch (error) {
        console.error(error);
        setRows(prevRows);
        setFeaturedCount(prevFeaturedCount);
        toast.error("Сервертэй холбогдоход алдаа гарлаа.");
      } finally {
        setActionLoading(false);
        setActiveRowId(null);
      }
    },
    [rows, featuredCount, status, toast],
  );

  const handlePreview = useCallback((item) => {
    window.open(`/preview/${item.id}`, "_blank", "noopener,noreferrer");
  }, []);

  const handleDuplicate = useCallback(
    async (item) => {
      if (!item?.id) return;
      try {
        setActionLoading(true);
        setActiveRowId(item.id);

        const response = await copyAssessment(item.id);
        // Анхаар: core-ийн question/copy/:id нь шинэ assessment-ийн ID-г
        // объект биш, шууд тоо хэлбэрээр буцаадаг (assessmentDao.create() → res.id).
        const newId = response?.data?.id ?? response?.data;

        if (response?.success && newId) {
          toast.success(
            `"${item.name}"-г хуулж, "Архив" төлөвтэй шинэ тест үүсгэлээ.`,
          );
          await fetchData({ page: 1 });
          router.push(`/test/${newId}`);
        } else {
          toast.error(
            response?.message || "Тест хуулахад алдаа гарлаа.",
          );
        }
      } catch (error) {
        console.error(error);
        toast.error("Сервертэй холбогдоход алдаа гарлаа.");
      } finally {
        setActionLoading(false);
        setActiveRowId(null);
      }
    },
    [fetchData, router, toast],
  );

  // "JSON татах" — тестийг бүх агуулга, зурагтай нь нэг файл болгож татна
  // (өөр орчны admin-д "JSON-оос оруулах"-аар оруулна).
  const handleExport = useCallback(async (item) => {
    if (!item?.id) return;
    const toastId = toast.loading(`"${item.name}"-г JSON файл болгож байна…`);
    try {
      const res = await fetch(`/api/assessment-transfer/${item.id}/export`);
      if (!res.ok) {
        const j = await res.json().catch(() => null);
        throw new Error(j?.message || "Тест татахад алдаа гарлаа.");
      }
      const blob = await res.blob();
      const cd = res.headers.get("Content-Disposition") || "";
      const m = cd.match(/filename\*=UTF-8''([^;]+)/);
      const filename = m ? decodeURIComponent(m[1]) : `hire-test-${item.id}.json`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      toast.success(
        `JSON файл татагдлаа. Өөр орчны admin-д "JSON-оос оруулах"-аар оруулна.`,
        { id: toastId },
      );
    } catch (error) {
      console.error(error);
      toast.error(error?.message || "Тест татахад алдаа гарлаа.", { id: toastId });
    }
  }, []);

  // "JSON-оос оруулах" — файлыг уншиж товчоог харуулна (баталгаажуулсны дараа оруулна).
  const handleImportFile = useCallback(async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const target = updateTargetRef.current;
    updateTargetRef.current = null;
    try {
      const text = await file.text();
      const b = JSON.parse(text);
      if (b?.format !== BUNDLE_FORMAT) {
        throw new Error("Энэ файл Hire-ийн тестийн экспорт (JSON татах) биш байна.");
      }
      if (target && (b.source?.env !== "supplier" || Number(b.source?.assessmentId) !== Number(target.sourceAssessmentId))) {
        throw new Error("Энэ файл энэ тестийн нийлүүлэгчийн орчны хувилбар биш байна.");
      }
      const len = (k) => (Array.isArray(b[k]) ? b[k].length : 0);
      setImportState({
        open: true,
        loading: false,
        target,
        text,
        preview: {
          name: b.assessment?.fields?.name,
          sourceId: b.source?.assessmentId,
          exportedAt: b.exportedAt,
          size: file.size,
          fileCount: len("files"),
          missingFiles: len("missingFiles"),
          counts: {
            questionCategories: len("questionCategories"),
            questions: len("questions"),
            answers: len("answers"),
            answerCategories: len("answerCategories"),
            formulas: len("assessmentFormulas") + (b.assessment?.formule ? 1 : 0),
            rules: len("rules"),
            pdfTemplates: len("pdfTemplates"),
            variables: len("variables"),
          },
        },
      });
    } catch (error) {
      toast.error(
        error instanceof SyntaxError
          ? "JSON файл уншигдсангүй."
          : error?.message || "Файл уншихад алдаа гарлаа.",
      );
    }
  }, []);

  const handleImport = useCallback(async () => {
    if (!importState.text) return;
    setImportState((s) => ({ ...s, loading: true }));
    const target = importState.target;
    try {
      if (target) {
        const res = await fetch(`/api/assessment-transfer/${target.id}/update`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: importState.text,
        });
        const json = await res.json().catch(() => null);
        if (!json?.success) throw new Error(json?.message || "Шинэчлэхэд алдаа гарлаа.");
        const { mode, texts, warnings = [] } = json.data;
        setImportState(EMPTY_IMPORT);
        toast.success(
          mode === "replace"
            ? `"${target.name}" бүтнээр шинэчлэгдлээ.`
            : `"${target.name}": ${texts} мөрийн текст ба тайлангийн загвар шинэчлэгдлээ.`,
        );
        for (const w of warnings) toast.warning(w, { duration: 15000 });
        await fetchData();
        return;
      }
      const res = await fetch("/api/assessment-transfer/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: importState.text,
      });
      const json = await res.json().catch(() => null);
      if (!json?.success || !json?.data?.id) {
        throw new Error(json?.message || "Тест оруулахад алдаа гарлаа.");
      }
      const { id, name, warnings = [] } = json.data;
      setImportState(EMPTY_IMPORT);
      toast.success(`"${name}" тест "Архив" төлөвтэй үүслээ.`);
      for (const w of warnings) toast.warning(w, { duration: 15000 });
      await fetchData({ page: 1 });
      router.push(`/test/${id}`);
    } catch (error) {
      console.error(error);
      setImportState((s) => ({ ...s, loading: false }));
      toast.error(error?.message || "Тест оруулахад алдаа гарлаа.");
    }
  }, [importState.text, importState.target, fetchData, router]);

  const handleDeleteClick = useCallback((item) => {
    setDeleteModal({ open: true, record: item });
  }, []);

  const handleDelete = useCallback(async () => {
    const item = deleteModal.record;
    if (!item?.id) return;

    try {
      setActionLoading(true);

      const response = await deleteAssessmentById(item.id);

      if (response?.success) {
        toast.success("Тест устсан.");
        setDeleteModal({ open: false, record: null });
        await fetchData({
          page:
            rows.length === 1 && pagination.page > 1
              ? pagination.page - 1
              : pagination.page,
        });
      } else {
        toast.error(response?.message || "Тест устгахад алдаа гарлаа.");
      }
    } catch (error) {
      console.error(error);
      toast.error("Сервертэй холбогдоход алдаа гарлаа.");
    } finally {
      setActionLoading(false);
    }
  }, [deleteModal.record, fetchData, rows.length, pagination.page, toast]);

  const handlePageChange = (nextPage) => {
    fetchData({
      page: nextPage,
      limit: pagination.limit,
    });
  };

  const handleLimitChange = (value) => {
    const nextLimit = Number(value);
    fetchData({
      page: 1,
      limit: nextLimit,
    });
  };

  const resetFilters = () => {
    setSearchText("");
    setDebouncedSearch("");
    setType("");
    setStatus("");
    setCategory("");
    setCreatedUser("");
    setSortValue("createdAt_DESC");
    fetchData({
      page: 1,
      limit: 10,
      search: "",
      nextType: "",
      nextCreatedUser: "",
      nextStatus: "",
      nextCategory: "",
      nextSort: "createdAt_DESC",
    });
  };

  const from =
    pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1;
  const to = Math.min(pagination.page * pagination.limit, pagination.total);

  const paginationItems = useMemo(
    () => getPaginationItems(pagination.page, pagination.totalPages || 1),
    [pagination.page, pagination.totalPages],
  );

  return (
    <>
      <InfoModal
        open={deleteModal.open}
        onOk={handleDelete}
        onCancel={() => setDeleteModal({ open: false, record: null })}
        text={`${
          deleteModal.record?.name || "Сонгосон тест"
        }-ийг устгах гэж байна. Итгэлтэй байна уу? Энэ үйлдлийг сэргээх боломжгүй.`}
        title="Тест устгах"
      />

      <ImportAssessmentModal
        open={importState.open}
        preview={importState.preview}
        loading={importState.loading}
        onOk={handleImport}
        onCancel={() => setImportState(EMPTY_IMPORT)}
        target={importState.target}
      />

      <OkModal
        open={featuredLimitModal.open}
        onOk={() => setFeaturedLimitModal({ open: false })}
        onCancel={() => setFeaturedLimitModal({ open: false })}
        text="Аль хэдийн 3 тест онцолсон байна. Нэмж тест онцлох боломжгүй."
      />

      <NewAssessment
        assessmentCategories={categories}
        isModalOpen={isModalOpen}
        handleOk={handleCreateAssessment}
        handleCancel={() => setIsModalOpen(false)}
        onCategoryCreate={refreshCategories}
      />

      <div className="px-5 py-6">
        <div className="mx-auto max-w-7xl">
          <section className="mb-6 overflow-hidden rounded-3xl border border-slate-200 bg-white">
            <div className="relative p-6 sm:p-8">
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_110%_50%,rgba(243,100,33,0.22)_0%,transparent_60%),radial-gradient(ellipse_at_85%_-20%,rgba(250,199,117,0.25)_0%,transparent_50%)]" />{" "}
              <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                <div>
                  <NotesBoldDuotone
                    className="text-main"
                    width={32}
                    height={32}
                  />
                  <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-gray-700 sm:text-3xl">
                    Тестийн сан
                  </h1>
                </div>

                <div className="flex flex-wrap gap-3">
                  <input
                    ref={importInputRef}
                    type="file"
                    accept="application/json,.json"
                    className="hidden"
                    onChange={handleImportFile}
                  />
                  {!isSupplier && (
                  <Button
                    variant="secondary"
                    onClick={() => {
                      updateTargetRef.current = null;
                      importInputRef.current?.click();
                    }}
                    title="Өөр орчноос (жиш: test) татсан JSON файлаар шинэ тест үүсгэх"
                  >
                    <UploadMinimalisticLineDuotone width={22} height={22} />
                    JSON-оос оруулах
                  </Button>
                  )}
                  {!supplierReadOnly && (
                  <Button onClick={() => setIsModalOpen(true)}>
                    <DocumentAddLineDuotone width={24} height={24} />
                    Тест үүсгэх
                  </Button>
                  )}
                </div>
              </div>
            </div>
          </section>

          <section className="mb-6 flex gap-2 rounded-3xl border border-slate-200 bg-white p-4 sm:p-5">
            <div className="flex-1">
              <SearchInput
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
              />
            </div>
            <FilterSelect
              value={createdUser}
              onChange={setCreatedUser}
              options={[
                { value: "", label: "Бүх админ" },
                ...createdUserOptions.map((user) => ({
                  value: String(user.id),
                  label: user.name,
                })),
              ]}
              icon={<UserLineDuotone width={18} />}
              placeholder="Үүсгэсэн"
            />
            <FilterSelect
              value={type}
              onChange={setType}
              options={typeOptions}
              icon={<DocumentTextLineDuotone width={18} />}
              placeholder="Төрөл сонгох"
            />

            <FilterSelect
              value={status}
              onChange={setStatus}
              options={statusOptions}
              icon={<CheckCircleBoldDuotone width={18} />}
              placeholder="Төлөв сонгох"
            />

            <FilterSelect
              value={category}
              onChange={setCategory}
              options={mainCategoryOptions}
              icon={<TestTubeMinimalisticLineDuotone width={18} />}
              placeholder="Ангилал сонгох"
              subOptions={subCategoryOptions}
            />

            <FilterSelect
              value={sortValue}
              onChange={setSortValue}
              options={sortOptions}
              icon={<SortFromTopToBottomLineDuotone width={18} />}
            />
          </section>

          {rows.length === 0 && !tableLoading ? (
            <EmptyState onReset={resetFilters} />
          ) : (
            <>
              <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white">
                <div className="grid grid-cols-26 gap-4 border-b border-slate-200 bg-slate-50 px-5 py-4 font-bold text-slate-800">
                  <div className="col-span-9">Тестийн нэр</div>
                  <div className="col-span-4">Үүсгэсэн</div>
                  <div className="col-span-2 text-center">Төлөв</div>
                  <div className="col-span-2 text-center">Үнэ</div>
                  <div className="col-span-2 text-center">Өгсөн тоо</div>
                  <div className="col-span-3 text-center">Сэтгэгдэл</div>
                  <div className="col-span-3 text-center">Шинэчилсэн</div>
                  <div className="col-span-1 text-center"></div>
                </div>
                {tableLoading ? (
                  <>
                    <SkeletonRow />
                    <SkeletonRow />
                    <SkeletonRow />
                    <SkeletonRow />
                    <SkeletonRow />
                  </>
                ) : (
                  rows.map((item) => {
                    const typeMeta = getTypeMeta(item.type);
                    const statusMeta = getStatusMeta(item.status);

                    return (
                      <div
                        key={item.id}
                        className="grid grid-cols-26 gap-4 border-t border-slate-100 px-5 py-4 transition hover:bg-slate-50"
                      >
                        <RowLink
                          {...(supplierReadOnly ? {} : { href: `/test/${item.id}` })}
                          className="col-span-9 min-w-0 pr-5 flex items-center"
                        >
                          <div className="flex items-start gap-3">
                            <div className="mt-0.5 rounded-xl bg-slate-100 px-2 py-1 text-main">
                              {typeMeta.icon}
                            </div>
                            <div className="min-w-0">
                              <p className="text-main! text-[15px] font-bold text-slate-900">
                                {item.name}
                                {REVIEW[item.reviewStatus] && (
                                  <span title={item.reviewNote || undefined} className="ml-2 align-middle rounded-full border px-2 py-0.5 text-[11px] font-medium text-slate-600">
                                    {REVIEW[item.reviewStatus].label}
                                  </span>
                                )}
                              </p>
                              <div className="flex items-center gap-3 text-[13px] text-slate-600">
                                <span className="inline-flex items-center gap-1">
                                  <TestTubeMinimalisticLineDuotone width={14} />
                                  {item.category || "-"}
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  <EyeBoldDuotone width={14} />
                                  {item.completeness ?? 0}%
                                </span>
                              </div>
                            </div>
                          </div>
                        </RowLink>

                        <div className="col-span-4 pr-3 flex flex-col justify-center text-slate-800">
                          <div className="flex gap-1">
                            {item.createdBy || "-"}
                          </div>
                          <div className="flex items-center gap-3 text-[13px] text-slate-600">
                            <span className="inline-flex items-center gap-1">
                              <CalendarLineDuotone width={14} />
                              <span className="mt-1">
                                {
                                  new Date(item.createdAt)
                                    .toISOString()
                                    .split("T")[0]
                                }
                              </span>
                            </span>
                          </div>
                        </div>

                        <div className="col-span-2 flex items-center justify-center">
                          <span
                            className={cn(
                              "inline-flex rounded-full border px-2.5 py-1 text-[13px] font-medium",
                              statusMeta.className,
                            )}
                          >
                            {statusMeta.label}
                          </span>
                        </div>

                        <div className="col-span-2 flex items-center justify-center font-medium text-slate-800">
                          {item.price > 0
                            ? item.price.toLocaleString() + "₮"
                            : "Үнэгүй"}
                        </div>
                        <div className="col-span-2 flex items-center justify-center text-slate-800">
                          <div className="flex flex-col items-center">
                            {item.count.toLocaleString()}
                          </div>
                        </div>
                        <div className="col-span-3 flex items-center justify-center text-slate-800">
                          <div className="flex flex-col items-center">
                            <div className="flex items-center gap-3">
                              <span className="text-main flex items-center gap-1">
                                <SmileCircleBoldDuotone width={16} />
                                <span className="mt-0.5">
                                  {item.percentage}%
                                </span>
                              </span>

                              <span className="flex items-center gap-1 text-emerald-700">
                                <Dialog2LineDuotone width={16} />
                                <span className="mt-0.5">{item.comments}</span>
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="col-span-3 flex items-center justify-center text-slate-600">
                          <span className="inline-flex items-center gap-1">
                            <CalendarLineDuotone width={18} />

                            <span className="mt-1">
                              {
                                new Date(item.updatedAt)
                                  .toISOString()
                                  .split("T")[0]
                              }
                            </span>
                          </span>
                        </div>

                        <div className="col-span-1 flex items-center justify-center ">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" className="w-9.5">
                                <MoreIcon />
                              </Button>
                            </DropdownMenuTrigger>

                            <DropdownMenuContent align="end">
                              {isSupplier && !supplierReadOnly && ["draft", "rejected"].includes(item.reviewStatus) && (
                                <DropdownMenuItem
                                  onClick={async () => {
                                    const r = await submitAssessment(item.id);
                                    if (!r.success) return toast.error(r.message || "Илгээж чадсангүй.");
                                    toast.success("Хянуулахаар илгээлээ.");
                                    fetchData();
                                  }}
                                >
                                  <CheckCircleBoldDuotone width={18} />
                                  Хянуулахаар илгээх
                                </DropdownMenuItem>
                              )}
                              {isSupplier && !supplierReadOnly && item.reviewStatus === "approved" && (
                                <DropdownMenuItem
                                  onClick={async () => {
                                    const r = await reopenAssessment(item.id);
                                    if (!r.success) return toast.error(r.message || "Нээж чадсангүй.");
                                    toast.success("Засахаар нээлээ — засаад дахин хянуулахаар илгээнэ үү.");
                                    fetchData();
                                  }}
                                >
                                  <CheckCircleBoldDuotone width={18} />
                                  Засах (дахин хянуулна)
                                </DropdownMenuItem>
                              )}
                              {!isSupplier && item.reviewStatus === "review" && (
                                <>
                                  <DropdownMenuItem onClick={() => setReview({ item, approve: true })}>
                                    <CheckCircleBoldDuotone width={18} />
                                    Батлах
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => setReview({ item, approve: false })}>
                                    Буцаах
                                  </DropdownMenuItem>
                                  <DropdownMenuSeparator />
                                </>
                              )}
                              {!isSupplier && (
                              <DropdownMenuSub>
                                <DropdownMenuSubTrigger
                                  onSelect={(e) => e.preventDefault()}
                                >
                                  <CheckCircleBoldDuotone width={18} />
                                  Төлөв өөрчлөх
                                </DropdownMenuSubTrigger>
                                <DropdownMenuPortal>
                                  <DropdownMenuSubContent>
                                    <DropdownMenuGroup>
                                      <DropdownMenuItem
                                        disabled={
                                          item.status === STATUS.FEATURED
                                        }
                                        onClick={() =>
                                          handleStatusChange(
                                            item,
                                            STATUS.FEATURED,
                                          )
                                        }
                                      >
                                        <div className="flex items-center gap-2">
                                          <div className="h-2 w-2 rounded-full bg-yellow-500" />
                                          <span className="font-medium">
                                            Онцлох
                                          </span>
                                        </div>
                                      </DropdownMenuItem>

                                      <DropdownMenuItem
                                        disabled={item.status === STATUS.OPEN}
                                        onClick={() =>
                                          handleStatusChange(item, STATUS.OPEN)
                                        }
                                      >
                                        <div className="flex items-center gap-2">
                                          <div className="h-2 w-2 rounded-full bg-main" />
                                          <span className="font-medium">
                                            Нээлттэй
                                          </span>
                                        </div>
                                      </DropdownMenuItem>

                                      <DropdownMenuItem
                                        disabled={
                                          item.status === STATUS.ARCHIVED
                                        }
                                        onClick={() =>
                                          handleStatusChange(
                                            item,
                                            STATUS.ARCHIVED,
                                          )
                                        }
                                      >
                                        <div className="flex items-center gap-2">
                                          <div className="h-2 w-2 rounded-full bg-gray-600" />
                                          <span className="font-medium">
                                            Архив
                                          </span>
                                        </div>
                                      </DropdownMenuItem>
                                    </DropdownMenuGroup>
                                  </DropdownMenuSubContent>
                                </DropdownMenuPortal>
                              </DropdownMenuSub>
                              )}

                              <DropdownMenuItem
                                onClick={() => handlePreview(item)}
                              >
                                <EyeBoldDuotone width={18} />
                                Урьдчилж харах
                              </DropdownMenuItem>

                              {SHOW_DUPLICATE_ACTION && !supplierReadOnly && (
                                <DropdownMenuItem
                                  onClick={() => handleDuplicate(item)}
                                >
                                  <CopyBoldDuotone width={18} />
                                  Хувилах
                                </DropdownMenuItem>
                              )}

                              {!isSupplier && item.sourceAssessmentId && (
                                <DropdownMenuItem
                                  onClick={() => {
                                    updateTargetRef.current = item;
                                    importInputRef.current?.click();
                                  }}
                                >
                                  <UploadMinimalisticLineDuotone width={18} />
                                  Prod-д шинэчлэх
                                </DropdownMenuItem>
                              )}
                              {!isSupplier && (
                              <DropdownMenuItem
                                onClick={() => handleExport(item)}
                              >
                                <DownloadMinimalisticLineDuotone width={18} />
                                JSON татах
                              </DropdownMenuItem>
                              )}

                              {isSuperAdmin && (
                                <>
                                  <DropdownMenuSeparator />

                                  <DropdownMenuItem
                                    onClick={() => handleDeleteClick(item)}
                                    variant="destructive"
                                  >
                                    <TrashBin2BoldDuotone width={18} />
                                    Устгах
                                  </DropdownMenuItem>
                                </>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </div>
                    );
                  })
                )}
              </section>

              <section className="mt-6 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white px-4 py-4 lg:flex-row lg:items-center lg:justify-between mb-2">
                <div className="text-slate-600">
                  {from}-с {to} / Нийт {pagination.total} тест
                </div>

                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between lg:justify-end">
                  <Select
                    value={String(pagination.limit)}
                    onValueChange={handleLimitChange}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>

                    <SelectContent position="popper" side="top" align="end">
                      <SelectGroup>
                        {[10, 20, 50, pagination.total].map((size) => (
                          <SelectItem key={size} value={String(size)}>
                            {size} / хуудас
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>

                  <Pagination>
                    <PaginationContent>
                      <PaginationItem>
                        <PaginationPrevious
                          href="#"
                          onClick={(e) => {
                            e.preventDefault();
                            if (pagination.page > 1 && !tableLoading) {
                              handlePageChange(pagination.page - 1);
                            }
                          }}
                          className={
                            pagination.page <= 1 || tableLoading
                              ? "pointer-events-none opacity-50"
                              : "cursor-pointer"
                          }
                        />
                      </PaginationItem>

                      {paginationItems.map((item, idx) =>
                        item === "ellipsis" ? (
                          <PaginationItem key={`ellipsis-${idx}`}>
                            <PaginationEllipsis />
                          </PaginationItem>
                        ) : (
                          <PaginationItem key={item}>
                            <PaginationLink
                              href="#"
                              isActive={pagination.page === item}
                              onClick={(e) => {
                                e.preventDefault();
                                if (item !== pagination.page && !tableLoading) {
                                  handlePageChange(item);
                                }
                              }}
                              className={
                                tableLoading
                                  ? "pointer-events-none opacity-50"
                                  : "cursor-pointer"
                              }
                            >
                              {item}
                            </PaginationLink>
                          </PaginationItem>
                        ),
                      )}

                      <PaginationItem>
                        <PaginationNext
                          href="#"
                          onClick={(e) => {
                            e.preventDefault();
                            if (
                              pagination.page < pagination.totalPages &&
                              !tableLoading
                            ) {
                              handlePageChange(pagination.page + 1);
                            }
                          }}
                          className={
                            pagination.page >= pagination.totalPages ||
                            tableLoading
                              ? "pointer-events-none opacity-50"
                              : "cursor-pointer"
                          }
                        />
                      </PaginationItem>
                    </PaginationContent>
                  </Pagination>
                </div>
              </section>
            </>
          )}
        </div>
      </div>
      {review && (
        <ReviewModal
          item={review.item}
          approve={review.approve}
          onClose={() => setReview(null)}
          onSubmit={async (body) => {
            const r = await reviewAssessment(review.item.id, body);
            if (!r.success) return toast.error(r.message || "Хадгалж чадсангүй.");
            toast.success(body.approve ? "Батлагдлаа. JSON татаж prod руу оруулна." : "Нийлүүлэгч рүү буцаалаа.");
            setReview(null);
            fetchData();
          }}
        />
      )}
    </>
  );
}
