// @ts-nocheck
import React, { useState, useEffect, useRef } from "react";
import classNames from "classnames";


const Grid = ({ board, puzzle, selected, setSelected, handleInput, greenCount, completedCells, completedGroups, hintedCells, hintedCell }) => {
    const [animationDelays, setAnimationDelays] = useState({});
    const prevCompletedGroupsRef = useRef(new Set());

    useEffect(() => {
        const nextCompletedGroupIds = new Set(completedGroups.map((group) => group.id));
        const newGroups = completedGroups.filter((group) => !prevCompletedGroupsRef.current.has(group.id));

        prevCompletedGroupsRef.current = nextCompletedGroupIds;

        if (newGroups.length === 0) {
            return undefined;
        }

        const nextAnimationDelays = {};
        let maxDelay = 0;

        newGroups.forEach((group, groupIndex) => {
            const groupOffset = groupIndex * 120;

            group.cells.forEach((cellId, cellIndex) => {
                const delay = groupOffset + cellIndex * 95;
                if (nextAnimationDelays[cellId] === undefined || delay < nextAnimationDelays[cellId]) {
                    nextAnimationDelays[cellId] = delay;
                }

                if (delay > maxDelay) {
                    maxDelay = delay;
                }
            });
        });

        setAnimationDelays(nextAnimationDelays);

        const timer = setTimeout(() => {
            setAnimationDelays({});
        }, maxDelay + 520);

        return () => clearTimeout(timer);
    }, [completedGroups]);

    return(
        <div className="container">
            <table className="table">
                <tbody>
                    {board.map((row,i) => {
                        return(
                            <tr key={i}>
                                {row.map((cell,j) => {
                                    const isPrefilled = puzzle[i][j] !== null;
                                    const cellIndex = i * 9 + j;
                                    const cellId = `${i}-${j}`;
                                    const animationDelay = animationDelays[cellId];
                                    const isAnimating = animationDelay !== undefined;
                                    const isHinted = hintedCells.has(cellId);
                                    const isLatestHint = hintedCell && hintedCell[0] === i && hintedCell[1] === j;
                                    const isCompleted = completedCells.has(cellId);
                                    const tdStyle = {
                                        ...(isCompleted ? { backgroundColor: '#22c55e' } : undefined),
                                        ...(isAnimating ? { '--completion-delay': `${animationDelay}ms` } : undefined),
                                    };
                                    const inputStyle = {
                                        ...(isCompleted ? { backgroundColor: '#22c55e', color: '#ffffff' } : undefined),
                                        ...(isAnimating ? { '--completion-delay': `${animationDelay}ms` } : undefined),
                                    };
                                    
                                    const tdClass = classNames('cell', {
                                        'selected': selected && i === selected[0] && j === selected[1],
                                        'same-row': selected && i === selected[0] && !(i === selected[0] && j === selected[1]),
                                        'same-col': selected && j === selected[1] && !(i === selected[0] && j === selected[1]),
                                        'same-box': selected && Math.floor(i/3) === Math.floor(selected[0]/3) && Math.floor(j/3) === Math.floor(selected[1]/3) && !(i === selected[0] && j === selected[1]),
                                        'green': cellIndex < greenCount,
                                        'completed': isCompleted,
                                        'completion-animation': isAnimating,
                                        'hinted': isHinted,
                                        'latest-hint': isLatestHint,
                                    });
                                    
                                    const inputClass = classNames({
                                        'selected': selected && i === selected[0] && j === selected[1],
                                        'same-row': selected && i === selected[0] && !(i === selected[0] && j === selected[1]),
                                        'same-col': selected && j === selected[1] && !(i === selected[0] && j === selected[1]),
                                        'same-box': selected && Math.floor(i/3) === Math.floor(selected[0]/3) && Math.floor(j/3) === Math.floor(selected[1]/3) && !(i === selected[0] && j === selected[1]),
                                        'hinted': isHinted,
                                        'latest-hint': isLatestHint,
                                    });
                                    
                                    return(
                                        <td key={j} className={tdClass} style={tdStyle}>
                                            <input
                                                type="text"
                                                maxLength={1}
                                                value={isPrefilled ? puzzle[i][j] : (cell === null ? '' : cell)}
                                                readOnly={isPrefilled || isHinted}
                                                onFocus={()=>{setSelected([i,j])}}
                                                onClick={()=>{setSelected([i,j])}}
                                                onChange={(e)=>{handleInput(i,j,e.target.value)}}
                                                className={inputClass}
                                                style={inputStyle}
                                            />
                                        </td>
                                    )
                                })}
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
};

export default Grid;