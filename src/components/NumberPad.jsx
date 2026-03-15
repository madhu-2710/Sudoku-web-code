import React from 'react';

const NumberPad = ({ selected, handleInput, isCellEditable }) => {
    const handleNumberClick = (num) => {
        if (selected) {
            handleInput(selected[0], selected[1], num.toString());
        }
    };

    const handleDelete = () => {
        if (selected) {
            handleInput(selected[0], selected[1], '');
        }
    };

    return (
        <div className="number-pad">
            <div className="number-pad-title">Enter Number</div>
            <div className="number-buttons">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
                    <button
                        key={num}
                        className="number-button"
                        onClick={() => handleNumberClick(num)}
                        disabled={!selected || !isCellEditable}
                    >
                        {num}
                    </button>
                ))}
            </div>
            <button 
                className="delete-button"
                onClick={handleDelete}
                disabled={!selected || !isCellEditable}
            >
                Delete
            </button>
        </div>
    );
};

export default NumberPad;
