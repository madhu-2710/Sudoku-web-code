import React, { useCallback, useEffect, useState, useRef } from 'react';
import './App.css';
import Grid from './components/Grid';
import Controls from './components/Controls';
import NumberPad from './components/NumberPad';
import { fetchPuzzle } from './fetch-puzzle';

const createEmptyBoard = () => Array.from({ length: 9 }, () => Array(9).fill(null));

const isCorrectCell = (board, solution, row, col) => board[row][col] !== null && board[row][col] === solution[row][col];

const getCompletedState = (board, solution) => {
  const completedCells = new Set();
  const completedGroups = [];
  const hasSolution = solution.some((row) => row.some((cell) => cell !== null));

  if (!hasSolution) {
    return { completedCells, completedGroups };
  }

  for (let row = 0; row < 9; row++) {
    const isComplete = board[row].every((_, col) => isCorrectCell(board, solution, row, col));
    if (isComplete) {
      const cells = [];
      for (let col = 0; col < 9; col++) {
        const cellId = `${row}-${col}`;
        completedCells.add(cellId);
        cells.push(cellId);
      }
      completedGroups.push({ id: `row-${row}`, cells });
    }
  }

  for (let col = 0; col < 9; col++) {
    let isComplete = true;
    for (let row = 0; row < 9; row++) {
      if (!isCorrectCell(board, solution, row, col)) {
        isComplete = false;
        break;
      }
    }

    if (isComplete) {
      const cells = [];
      for (let row = 0; row < 9; row++) {
        const cellId = `${row}-${col}`;
        completedCells.add(cellId);
        cells.push(cellId);
      }
      completedGroups.push({ id: `col-${col}`, cells });
    }
  }

  for (let box = 0; box < 9; box++) {
    const boxRow = Math.floor(box / 3) * 3;
    const boxCol = (box % 3) * 3;
    let isComplete = true;

    for (let rowOffset = 0; rowOffset < 3; rowOffset++) {
      for (let colOffset = 0; colOffset < 3; colOffset++) {
        const row = boxRow + rowOffset;
        const col = boxCol + colOffset;
        if (!isCorrectCell(board, solution, row, col)) {
          isComplete = false;
        }
      }
    }

    if (isComplete) {
      const cells = [];
      for (let rowOffset = 0; rowOffset < 3; rowOffset++) {
        for (let colOffset = 0; colOffset < 3; colOffset++) {
          const cellId = `${boxRow + rowOffset}-${boxCol + colOffset}`;
          completedCells.add(cellId);
          cells.push(cellId);
        }
      }
      completedGroups.push({ id: `box-${box}`, cells });
    }
  }

  return { completedCells, completedGroups };
};

const formatValues = (values) => values.length > 0 ? values.join(', ') : 'none';
const getMissingDigits = (values) => [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((digit) => !values.includes(digit));

const getRowValues = (board, row) => Array.from(new Set(board[row].filter((cell) => cell !== null))).sort((a, b) => a - b);

const getColValues = (board, col) => {
  const values = [];
  for (let rowIndex = 0; rowIndex < 9; rowIndex++) {
    const cellValue = board[rowIndex][col];
    if (cellValue !== null && !values.includes(cellValue)) {
      values.push(cellValue);
    }
  }
  return values.sort((a, b) => a - b);
};

const getBoxValues = (board, row, col) => {
  const values = [];
  const boxRowStart = Math.floor(row / 3) * 3;
  const boxColStart = Math.floor(col / 3) * 3;

  for (let rowOffset = 0; rowOffset < 3; rowOffset++) {
    for (let colOffset = 0; colOffset < 3; colOffset++) {
      const cellValue = board[boxRowStart + rowOffset][boxColStart + colOffset];
      if (cellValue !== null && !values.includes(cellValue)) {
        values.push(cellValue);
      }
    }
  }

  return values.sort((a, b) => a - b);
};

const getCellCandidates = (board, row, col) => {
  if (board[row][col] !== null) {
    return [];
  }

  const rowValues = getRowValues(board, row);
  const colValues = getColValues(board, col);
  const boxValues = getBoxValues(board, row, col);
  const blockedValues = Array.from(new Set([...rowValues, ...colValues, ...boxValues]));
  return [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((digit) => !blockedValues.includes(digit));
};

const getBoardWithClearedCell = (board, row, col) => board.map((currentRow, rowIndex) =>
  currentRow.map((cell, colIndex) => (rowIndex === row && colIndex === col ? null : cell))
);

const getHintExplanation = (board, solution, row, col, value, priorValue) => {
  const boardForLogic = getBoardWithClearedCell(board, row, col);
  const rowValues = getRowValues(boardForLogic, row);
  const colValues = getColValues(boardForLogic, col);
  const boxValues = getBoxValues(boardForLogic, row, col);
  const blockedValues = Array.from(new Set([...rowValues, ...colValues, ...boxValues])).sort((a, b) => a - b);
  const candidates = getCellCandidates(boardForLogic, row, col);
  const missingFromRow = getMissingDigits(rowValues);
  const missingFromCol = getMissingDigits(colValues);
  const missingFromBox = getMissingDigits(boxValues);
  const rowNumber = row + 1;
  const colNumber = col + 1;
  const boxNumber = Math.floor(row / 3) * 3 + Math.floor(col / 3) + 1;
  const solvedValue = solution[row][col];

  if (candidates.length === 1 && candidates[0] === solvedValue) {
    return `Why ${value} goes in row ${rowNumber}, column ${colNumber}:
Row ${rowNumber} is missing ${formatValues(missingFromRow)}.
Column ${colNumber} is missing ${formatValues(missingFromCol)}.
3x3 box ${boxNumber} is missing ${formatValues(missingFromBox)}.
Numbers already blocking this cell are ${formatValues(blockedValues)}.
That leaves only ${formatValues(candidates)} as a valid candidate.
Because only ${value} fits, we place ${value} in this cell.`;
  }

  const correctionLine = priorValue === null
    ? 'The current board does not narrow this cell down to one candidate yet.'
    : `The current value ${priorValue} is not correct for this puzzle, so we clear it before checking this cell logically.`;

  return `Why ${value} goes in row ${rowNumber}, column ${colNumber}:
${correctionLine}
Ignoring this cell for a moment, row ${rowNumber} is missing ${formatValues(missingFromRow)}.
Column ${colNumber} is missing ${formatValues(missingFromCol)}.
3x3 box ${boxNumber} is missing ${formatValues(missingFromBox)}.
The numbers currently blocking this square are ${formatValues(blockedValues)}.
From the current board, the possible candidates are ${formatValues(candidates)}.
Because other entries may still be incomplete or incorrect, the hint uses the solved puzzle to confirm that ${value} is the right number here.`;
};

function App() {
  const [board, setBoard] = useState(createEmptyBoard);
  const [puzzle, setPuzzle] = useState(createEmptyBoard);

  const [status, setStatus] = useState("");

  const [solution, setSolution] = useState(createEmptyBoard);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [hintedCell, setHintedCell] = useState(null);
  const [hintedCells, setHintedCells] = useState(() => new Set());
  const [hintExplanation, setHintExplanation] = useState('');
  const [completedCells, setCompletedCells] = useState(() => new Set());
  const [completedGroups, setCompletedGroups] = useState([]);

  const hasFetched = useRef(false);

  useEffect(() => {
    if (hasFetched.current) return;
    hasFetched.current = true;

    fetchPuzzle({
      setError,
      setStatus,
      setPuzzle,
      setSolution,
      setBoard,
      setSelected,
    });
  },[]);

  const [greenCount, setGreenCount] = useState(0);

  const syncCompletedState = useCallback((nextBoard) => {
    const { completedCells: nextCompletedCells, completedGroups: nextCompletedGroups } = getCompletedState(nextBoard, solution);
    setCompletedCells(nextCompletedCells);
    setCompletedGroups(nextCompletedGroups);
  }, [solution]);

  const isCellLocked = useCallback((row, col) => {
    if (row === null || col === null) {
      return false;
    }

    return puzzle[row][col] !== null || hintedCells.has(`${row}-${col}`);
  }, [puzzle, hintedCells]);

  const handleCheck = () => {
    const flatBoard = board.flat();
    const flatSolution = solution.flat();
    const filledCells = flatBoard.filter((cell) => cell !== null).length;
    const emptyCells = flatBoard.length - filledCells;
    const incorrectCount = flatBoard.reduce((count, cell, index) => {
      if (cell === null) {
        return count;
      }

      return cell === flatSolution[index] ? count : count + 1;
    }, 0);

    if(flatBoard.every((cell, index) => cell === flatSolution[index])){
      setStatus("Congratulations! You solved the puzzle!");
      let count = 0;
      const totalCells = 81;
      const interval = setInterval(() => {
        count++;
        setGreenCount(count);
        if(count === totalCells){
          clearInterval(interval);
        }
      },30);
    } else if (incorrectCount > 0) {
      setStatus(`${incorrectCount} filled cell${incorrectCount === 1 ? '' : 's'} ${incorrectCount === 1 ? 'is' : 'are'} incorrect. Keep trying!`);
    } else if (filledCells > 0) {
      setStatus(`All filled numbers are correct so far. ${emptyCells} cell${emptyCells === 1 ? '' : 's'} left to solve.`);
    } else {
      setStatus('No numbers filled yet. Start with any empty cell.');
    }
  }
  const handleReset = () => {
    setBoard(puzzle.map(row => [...row]));
    setStatus("");
    setHintExplanation('');
    setSelected(null);
    setHintedCell(null);
    setHintedCells(new Set());
    setGreenCount(0);
  }
  const handleNewPuzzle = () => {
    setGreenCount(0);
    setHintExplanation('');
    setHintedCell(null);
    setHintedCells(new Set());
    // fetch a new puzzle and reset board state
    fetchPuzzle({
      setError,
      setStatus,
      setPuzzle,
      setSolution,
      setBoard,
      setSelected,
    });
  }

  const handleHint = () => {
    const hasSolution = solution.some((row) => row.some((cell) => cell !== null));
    if (!hasSolution) {
      setStatus('Hint is not ready yet.');
      setHintExplanation('');
      return;
    }

    const needsHint = (row, col) => puzzle[row][col] === null && board[row][col] !== solution[row][col];

    let hintTarget = null;
    let hintMode = 'automatic';

    if (selected && needsHint(selected[0], selected[1])) {
      hintTarget = selected;
      hintMode = board[selected[0]][selected[1]] === null ? 'selected-empty' : 'selected-incorrect';
    } else {
      for (let row = 0; row < 9 && !hintTarget; row++) {
        for (let col = 0; col < 9; col++) {
          if (needsHint(row, col)) {
            hintTarget = [row, col];
            hintMode = board[row][col] === null ? 'empty' : 'incorrect';
            break;
          }
        }
      }
    }

    if (!hintTarget) {
      setStatus('No hint is needed. The board has no empty or incorrect editable cells.');
      setHintExplanation('Hints fill one editable cell directly from the solved board.');
      return;
    }

    const [row, col] = hintTarget;
    const hintedValue = solution[row][col];
    const priorValue = board[row][col];
    const nextBoard = board.map((currentRow, currentRowIndex) =>
      currentRow.map((cell, currentColIndex) => {
        if (currentRowIndex === row && currentColIndex === col) {
          return hintedValue;
        }
        return cell;
      })
    );
    const explanation = getHintExplanation(board, solution, row, col, hintedValue, priorValue);

    setBoard(nextBoard);
    syncCompletedState(nextBoard);
    setHintedCells((prev) => {
      const next = new Set(prev);
      next.add(`${row}-${col}`);
      return next;
    });

    setSelected([row, col]);
    setHintedCell([row, col]);
    setHintExplanation(explanation);
    setStatus(
      hintMode === 'selected-empty' || hintMode === 'selected-incorrect'
        ? `Hint updated your selected cell at row ${row + 1}, column ${col + 1}.`
        : `Hint updated row ${row + 1}, column ${col + 1}.`
    );

    window.setTimeout(() => {
      setHintedCell((current) => {
        if (current && current[0] === row && current[1] === col) {
          return null;
        }
        return current;
      });
    }, 1200);
  }

  useEffect(() => {
    syncCompletedState(board);
  }, [board, syncCompletedState]);

  const handleInput = useCallback((i, j, value) => {
    if (isCellLocked(i, j)) {
      return;
    }

    if (value !== '' && typeof value === 'string' && !/^[1-9]$/.test(value)) {
      return;
    }

    if (value === '' || (value >= 1 && value <= 9) || (typeof value === 'string' && /^[1-9]$/.test(value))) {
      const nextValue = value === '' ? null : Number.parseInt(value, 10);
      setBoard((prev) =>
        prev.map((row, r) =>
          row.map((cell, c) => {
            if (r === i && c === j) {
              return nextValue;
            }
            return cell;
          })
        )
      );
    }
  }, [isCellLocked]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      // Handle number keys 1-9
      if (selected && e.key >= '1' && e.key <= '9') {
        handleInput(selected[0], selected[1], e.key);
        e.preventDefault();
      }
      // Handle Delete or Backspace to clear cell
      if (selected && (e.key === 'Delete' || e.key === 'Backspace')) {
        handleInput(selected[0], selected[1], '');
        e.preventDefault();
      }
      // Handle arrow keys for navigation
      if (e.key === 'ArrowUp' && selected) {
        const newRow = Math.max(0, selected[0] - 1);
        setSelected([newRow, selected[1]]);
        e.preventDefault();
      }
      if (e.key === 'ArrowDown' && selected) {
        const newRow = Math.min(8, selected[0] + 1);
        setSelected([newRow, selected[1]]);
        e.preventDefault();
      }
      if (e.key === 'ArrowLeft' && selected) {
        const newCol = Math.max(0, selected[1] - 1);
        setSelected([selected[0], newCol]);
        e.preventDefault();
      }
      if (e.key === 'ArrowRight' && selected) {
        const newCol = Math.min(8, selected[1] + 1);
        setSelected([selected[0], newCol]);
        e.preventDefault();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selected, handleInput]);

  const isSelectedCellEditable = selected ? !isCellLocked(selected[0], selected[1]) : false;

  return (
    <div style={{ textAlign: 'center', paddingTop: '16px' }}>
      <h1>Sudoku</h1>
      {error && <div style={{ color: 'red', marginBottom: '10px' }}>{error}</div>}
      <div style={{ display: 'flex', justifyContent: 'center', gap: '40px', alignItems: 'flex-start' }}>
        <Grid 
          board={board}
          puzzle={puzzle}
          selected={selected} 
          setSelected={setSelected}
          handleInput={handleInput}
          greenCount={greenCount}
          completedCells={completedCells}
          completedGroups={completedGroups}
          hintedCells={hintedCells}
          hintedCell={hintedCell}
        ></Grid>
        <NumberPad selected={selected} handleInput={handleInput} isCellEditable={isSelectedCellEditable} />
      </div>
      <Controls
        handleCheck={handleCheck}
        handleHint={handleHint}
        handleReset={handleReset}
        handleNewPuzzle={handleNewPuzzle}
      />
    {hintExplanation && <div className="hint-explanation">{hintExplanation}</div>}
    {status && <div className="status">{status}</div>}
    </div>
  )
}

export default App
