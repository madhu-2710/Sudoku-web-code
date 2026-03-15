const Controls = ({ handleCheck, handleHint, handleReset, handleNewPuzzle }) => {
    return(
        <div style={{ marginTop: 20}}>
            <button style={{marginRight : 8}} onClick={handleCheck}>Check</button>
            <button style={{marginRight : 8}} onClick={handleHint}>Hint</button>
            <button style={{marginRight : 8}} onClick={handleReset}>Reset</button>
            <button style={{marginRight : 8}} onClick={handleNewPuzzle}>New Puzzle</button>
            <div style={{ marginTop: 10, fontSize: 14, color: '#d9d9d9' }}>
                Hint fills one empty or incorrect editable cell using the solved board and locks it in place.
            </div>
        </div>
    );
}   

export default Controls;