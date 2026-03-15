const SUDOKU_API = 'https://sugoku.onrender.com/board?difficulty=easy'

const cloneBoard = (board) => board.map((row) => [...row]);

const isValidPlacement = (board, row, col, value) => {
    for (let index = 0; index < 9; index++) {
        if (board[row][index] === value || board[index][col] === value) {
            return false;
        }
    }

    const boxRowStart = Math.floor(row / 3) * 3;
    const boxColStart = Math.floor(col / 3) * 3;

    for (let rowOffset = 0; rowOffset < 3; rowOffset++) {
        for (let colOffset = 0; colOffset < 3; colOffset++) {
            if (board[boxRowStart + rowOffset][boxColStart + colOffset] === value) {
                return false;
            }
        }
    }

    return true;
};

const solveSudoku = (board) => {
    for (let row = 0; row < 9; row++) {
        for (let col = 0; col < 9; col++) {
            if (board[row][col] !== 0) {
                continue;
            }

            for (let value = 1; value <= 9; value++) {
                if (!isValidPlacement(board, row, col, value)) {
                    continue;
                }

                board[row][col] = value;

                if (solveSudoku(board)) {
                    return true;
                }

                board[row][col] = 0;
            }

            return false;
        }
    }

    return true;
};

// Fallback sample puzzle if API fails
const SAMPLE_PUZZLE = [
    [5, 3, null, null, 7, null, null, null, null],
    [6, null, null, 1, 9, 5, null, null, null],
    [null, 9, 8, null, null, null, null, 6, null],
    [8, null, null, null, 6, null, null, null, 3],
    [4, null, null, 8, null, 3, null, null, 1],
    [7, null, null, null, 2, null, null, null, 6],
    [null, 6, null, null, null, null, 2, 8, null],
    [null, null, null, 4, 1, 9, null, null, 5],
    [null, null, null, null, 8, null, null, 7, 9]
];

const SAMPLE_SOLUTION = [
    [5, 3, 4, 6, 7, 8, 9, 1, 2],
    [6, 7, 2, 1, 9, 5, 3, 4, 8],
    [1, 9, 8, 3, 4, 2, 5, 6, 7],
    [8, 5, 9, 7, 6, 1, 4, 2, 3],
    [4, 2, 6, 8, 5, 3, 7, 9, 1],
    [7, 1, 3, 9, 2, 4, 8, 5, 6],
    [9, 6, 1, 5, 3, 7, 2, 8, 4],
    [2, 8, 7, 4, 1, 9, 6, 3, 5],
    [3, 4, 5, 2, 8, 6, 1, 7, 9]
];

export const fetchPuzzle = async ({
    setError,
    setStatus,
    setSolution,
    setBoard,
    setSelected,
    setPuzzle
}) => {
    setError('')
    setStatus('')
    try{
        const res = await fetch(SUDOKU_API)
        if(!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
        const data = await res.json();
        
        // The API returns board (puzzle) with 0s as empty cells
        const board = data.board;
        if(!board) throw new Error('Invalid puzzle data');
        
        // Convert 0s to null for the puzzle display
        const puzzle = board.map(row => row.map(cell => cell === 0 ? null : cell));

        const solvedBoard = cloneBoard(board);
        if (!solveSudoku(solvedBoard)) {
            throw new Error('Unable to solve fetched puzzle');
        }

        const solution = solvedBoard;

        setPuzzle(puzzle);
        setSolution(solution);
        setBoard(puzzle.map(row => [...row]));
        setSelected(null);

    }
    catch(e){
        console.error('Puzzle fetch error:', e);
        // use offline sample silently so the game still works
        setError('');
        // Use sample puzzle as fallback
        setPuzzle(SAMPLE_PUZZLE.map(row => [...row]));
        setSolution(SAMPLE_SOLUTION.map(row => [...row]));
        setBoard(SAMPLE_PUZZLE.map(row => [...row]));
        setSelected(null);
    }
}
