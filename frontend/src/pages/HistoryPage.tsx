import React, { useState, useEffect } from "react";
import { getExpenses, createExpense, fetchCategories, createCategory } from "../services/api";
import { Category, Expense, ExpenseFormData } from "../types";
import YearNavigation from "../components/YearNavigation";
import { MonthNavigation } from "../components/MonthNavigation";
import CategoryBreakdown from "../components/CategoryBreakdown";
import { CalendarExpenseTable } from "../components/CalendarExpenseTable";
import { ExpenseForm } from "../components/ExpenseForm";
import { CategoryForm } from "../components/CategoryForm";
import { Modal, Button } from "../vibes";
import { COLORS } from "../constants/colors";

const HistoryPage: React.FC = () => {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);

  const getInitialYearMonth = () => {
    const params = new URLSearchParams(window.location.search);
    const currentDate = new Date();
    const yearParam = params.get("year");
    const monthParam = params.get("month");
    return {
      year: yearParam ? parseInt(yearParam) : currentDate.getFullYear(),
      month: monthParam ? parseInt(monthParam) : currentDate.getMonth() + 1,
    };
  };

  const initial = getInitialYearMonth();
  const [selectedYear, setSelectedYear] = useState(initial.year);
  const [selectedMonth, setSelectedMonth] = useState(initial.month);

  const updateURL = (year: number, month: number) => {
    const params = new URLSearchParams();
    params.set("year", year.toString());
    params.set("month", month.toString());
    window.history.pushState({}, "", `${window.location.pathname}?${params.toString()}`);
  };

  useEffect(() => {
    updateURL(selectedYear, selectedMonth);
    loadCategories();
  }, []);

  useEffect(() => {
    loadExpenses();
  }, [selectedYear, selectedMonth]);

  const loadExpenses = async () => {
    try {
      setLoading(true);
      const data = await getExpenses(selectedYear, selectedMonth);
      setExpenses(data);
    } catch (error) {
      console.error("Error fetching expenses:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadCategories = async () => {
    try {
      const data = await fetchCategories();
      setCategories(data);
    } catch (error) {
      console.error("Error fetching categories:", error);
    }
  };

  const handleYearChange = (year: number) => {
    setSelectedYear(year);
    updateURL(year, selectedMonth);
  };

  const handleMonthChange = (month: number) => {
    setSelectedMonth(month);
    updateURL(selectedYear, month);
  };

  const handleAddExpense = async (data: ExpenseFormData) => {
    try {
      await createExpense(data);
      setIsExpenseModalOpen(false);
      loadExpenses();
    } catch (error) {
      console.error("Error creating expense:", error);
      throw error;
    }
  };

  const handleAddCategory = async (name: string) => {
    await createCategory(name);
    await loadCategories();
    setIsCategoryModalOpen(false);
  };

  const categoryData = expenses.reduce(
    (acc, expense) => {
      const category = expense.category || "Uncategorized";
      if (!acc[category]) acc[category] = { category, amount: 0, count: 0 };
      acc[category].amount += Number(expense.amount);
      acc[category].count += 1;
      return acc;
    },
    {} as Record<string, { category: string; amount: number; count: number }>,
  );

  const categorySummary = Object.values(categoryData).sort((a, b) => b.amount - a.amount);
  const total = categorySummary.reduce((sum, cat) => sum + cat.amount, 0);
  const totalCount = categorySummary.reduce((sum, cat) => sum + cat.count, 0);

  const pageStyle: React.CSSProperties = { padding: "48px 64px", minHeight: "100vh", background: COLORS.secondary.s01 };
  const headerStyle: React.CSSProperties = { display: "flex", alignItems: "center", gap: "24px", justifyContent: "space-between" };
  const leftHeaderStyle: React.CSSProperties = { display: "flex", alignItems: "center", gap: "24px" };
  const titleStyle: React.CSSProperties = { fontSize: "40px", fontWeight: 700, color: COLORS.secondary.s10, margin: 0, flexShrink: 0 };
  const loadingStyle: React.CSSProperties = { display: "flex", justifyContent: "center", alignItems: "center", padding: "48px", fontSize: "18px", color: COLORS.secondary.s08 };

  return (
    <div style={pageStyle}>
      <div style={headerStyle}>
        <div style={leftHeaderStyle}>
          <h1 style={titleStyle}>Expense History</h1>
          <YearNavigation currentYear={selectedYear} onYearChange={handleYearChange} />
        </div>
        <div style={{ display: "flex", gap: "0.75rem" }}>
          <Button variant="secondary" onClick={() => setIsCategoryModalOpen(true)}>
            Add Category
          </Button>
          <Button variant="primary" onClick={() => setIsExpenseModalOpen(true)}>
            Add Expense
          </Button>
        </div>
      </div>

      <MonthNavigation currentMonth={selectedMonth} currentYear={selectedYear} onMonthChange={handleMonthChange} />

      <div>
        {loading ? (
          <div style={loadingStyle}>Loading...</div>
        ) : (
          <>
            <CategoryBreakdown categories={categorySummary} total={total} totalCount={totalCount} />
            <div style={{ marginTop: "32px" }}>
              <CalendarExpenseTable expenses={expenses} onExpenseUpdated={loadExpenses} />
            </div>
          </>
        )}
      </div>

      <Modal isOpen={isExpenseModalOpen} onClose={() => setIsExpenseModalOpen(false)} title="Add New Expense">
        <ExpenseForm
          onSubmit={handleAddExpense}
          onCancel={() => setIsExpenseModalOpen(false)}
          categories={categories}
        />
      </Modal>

      <Modal isOpen={isCategoryModalOpen} onClose={() => setIsCategoryModalOpen(false)} title="Add New Category">
        <CategoryForm
          onSubmit={handleAddCategory}
          onCancel={() => setIsCategoryModalOpen(false)}
        />
      </Modal>
    </div>
  );
};

export default HistoryPage;
