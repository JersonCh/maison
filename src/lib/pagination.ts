export type PageItem = number | "ellipsis-left" | "ellipsis-right";

/**
 * Calcula los números de página visibles con elipsis cuando hay más de 7 páginas.
 */
export function generarPaginasVisibles(
  currentPage: number,
  totalPages: number,
  siblings = 1,
): PageItem[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const leftSibling = Math.max(currentPage - siblings, 2);
  const rightSibling = Math.min(currentPage + siblings, totalPages - 1);

  const showLeftDots = leftSibling > 2;
  const showRightDots = rightSibling < totalPages - 1;

  if (!showLeftDots && showRightDots) {
    const leftCount = 3 + 2 * siblings;
    return [
      ...Array.from({ length: leftCount }, (_, i) => i + 1),
      "ellipsis-right",
      totalPages,
    ];
  }

  if (showLeftDots && !showRightDots) {
    const rightCount = 3 + 2 * siblings;
    const start = totalPages - rightCount + 1;
    return [
      1,
      "ellipsis-left",
      ...Array.from({ length: rightCount }, (_, i) => start + i),
    ];
  }

  const middleLength = rightSibling - leftSibling + 1;
  return [
    1,
    "ellipsis-left",
    ...Array.from({ length: middleLength }, (_, i) => leftSibling + i),
    "ellipsis-right",
    totalPages,
  ];
}
