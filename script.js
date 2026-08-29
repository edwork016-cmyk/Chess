/* =========================================
   CHESS GAME
========================================= */


/* =========================================
   DOM
========================================= */

const boardElement =
    document.getElementById("board");

const statusElement =
    document.getElementById("status");

const turnElement =
    document.getElementById("turn");

const movesElement =
    document.getElementById("moves");

const newGameButton =
    document.getElementById("newGame");

const gameOverElement =
    document.getElementById("gameOver");

const gameOverTitle =
    document.getElementById("gameOverTitle");

const gameOverText =
    document.getElementById("gameOverText");

const gameOverIcon =
    document.getElementById("gameOverIcon");

const gameOverNewGame =
    document.getElementById(
        "gameOverNewGame"
    );

const promotionElement =
    document.getElementById("promotion");

const blackCapturedElement =
    document.getElementById(
        "blackCaptured"
    );

const whiteCapturedElement =
    document.getElementById(
        "whiteCaptured"
    );


/* =========================================
   PIECES
========================================= */

const PIECES = {

    w: {
        k: "♔",
        q: "♕",
        r: "♖",
        b: "♗",
        n: "♘",
        p: "♙"
    },

    b: {
        k: "♚",
        q: "♛",
        r: "♜",
        b: "♝",
        n: "♞",
        p: "♟"
    }

};


/* =========================================
   PIECE VALUES
========================================= */

const PIECE_VALUES = {

    p: 100,
    n: 320,
    b: 330,
    r: 500,
    q: 900,
    k: 20000

};


/* =========================================
   GAME STATE
========================================= */

let board = [];

let turn = "w";

let selected = null;

let legalMoves = [];

let moveHistory = [];

let lastMove = null;

let captured = {
    w: [],
    b: []
};

let enPassantTarget = null;

let pendingPromotion = null;

let gameOver = false;

let castlingRights;

let halfmoveClock = 0;

let positionHistory = {};

let gameMode = "pvp";

let botThinking = false;


/* =========================================
   BOT
========================================= */

const BOT_COLOR = "b";


/* =========================================
   NEW GAME
========================================= */

function newGame() {

    board = [

        ["br","bn","bb","bq","bk","bb","bn","br"],

        ["bp","bp","bp","bp","bp","bp","bp","bp"],

        [null,null,null,null,null,null,null,null],

        [null,null,null,null,null,null,null,null],

        [null,null,null,null,null,null,null,null],

        [null,null,null,null,null,null,null,null],

        ["wp","wp","wp","wp","wp","wp","wp","wp"],

        ["wr","wn","wb","wq","wk","wb","wn","wr"]

    ];


    turn = "w";

    selected = null;

    legalMoves = [];

    moveHistory = [];

    lastMove = null;

    captured = {
        w: [],
        b: []
    };

    enPassantTarget = null;

    pendingPromotion = null;

    gameOver = false;

    botThinking = false;

    halfmoveClock = 0;


    positionHistory = {};

    positionHistory[
        getPositionKey(board)
    ] = 1;


    castlingRights = {

        w: {
            k: true,
            q: true
        },

        b: {
            k: true,
            q: true
        }

    };


    promotionElement.classList.add(
        "hidden"
    );

    gameOverElement.classList.add(
        "hidden"
    );


    render();

}


/* =========================================
   RENDER
========================================= */

function render() {

    boardElement.innerHTML = "";


    for (
        let row = 0;
        row < 8;
        row++
    ) {

        for (
            let col = 0;
            col < 8;
            col++
        ) {

            const square =
                document.createElement(
                    "div"
                );


            square.className =
                (row + col) % 2 === 0
                    ? "square light"
                    : "square dark";


            square.dataset.row = row;

            square.dataset.col = col;


            /* SELECTED */

            if (
                selected &&
                selected.row === row &&
                selected.col === col
            ) {

                square.classList.add(
                    "selected"
                );

            }


            /* LAST MOVE */

            if (
                lastMove &&
                (
                    (
                        lastMove.from.row === row &&
                        lastMove.from.col === col
                    )
                    ||
                    (
                        lastMove.to.row === row &&
                        lastMove.to.col === col
                    )
                )
            ) {

                square.classList.add(
                    "last-move"
                );

            }


            /* LEGAL MOVE */

            const legal =
                legalMoves.find(
                    move =>
                        move.row === row &&
                        move.col === col
                );


            if (legal) {

                square.classList.add(
                    "legal"
                );


                if (board[row][col]) {

                    square.classList.add(
                        "capture"
                    );

                }

            }


            /* PIECE */

            const piece =
                board[row][col];


            if (piece) {

                const color =
                    piece[0];

                const type =
                    piece[1];


                const pieceElement =
                    document.createElement(
                        "span"
                    );


                pieceElement.className =
                    color === "w"
                        ? "piece white-piece"
                        : "piece black-piece";


                pieceElement.textContent =
                    PIECES[color][type];


                square.appendChild(
                    pieceElement
                );

            }


            /* RANK */

            if (col === 0) {

                const rank =
                    document.createElement(
                        "span"
                    );


                rank.className =
                    "coordinate rank";


                rank.textContent =
                    8 - row;


                square.appendChild(
                    rank
                );

            }


            /* FILE */

            if (row === 7) {

                const file =
                    document.createElement(
                        "span"
                    );


                file.className =
                    "coordinate file";


                file.textContent =
                    String.fromCharCode(
                        97 + col
                    );


                square.appendChild(
                    file
                );

            }


            square.addEventListener(
                "click",
                handleSquareClick
            );


            boardElement.appendChild(
                square
            );

        }

    }


    markCheck();

    updateStatus();

    renderMoves();

    renderCaptured();

}


/* =========================================
   SQUARE CLICK
========================================= */

function handleSquareClick(event) {

    if (
        gameOver ||
        pendingPromotion ||
        botThinking
    ) {
        return;
    }


    /* BOT TURN */

    if (
        gameMode !== "pvp" &&
        turn === BOT_COLOR
    ) {
        return;
    }


    const square =
        event.currentTarget;


    const row =
        Number(
            square.dataset.row
        );


    const col =
        Number(
            square.dataset.col
        );


    const piece =
        board[row][col];


    if (selected) {

        const move =
            legalMoves.find(
                m =>
                    m.row === row &&
                    m.col === col
            );


        if (move) {

            makeMove(
                selected.row,
                selected.col,
                row,
                col
            );

            return;

        }


        if (
            piece &&
            piece[0] === turn
        ) {

            selectSquare(
                row,
                col
            );

            return;

        }


        selected = null;

        legalMoves = [];

        render();

        return;

    }


    if (
        piece &&
        piece[0] === turn
    ) {

        selectSquare(
            row,
            col
        );

    }

}


/* =========================================
   SELECT
========================================= */

function selectSquare(row, col) {

    selected = {
        row,
        col
    };


    legalMoves =
        getLegalMoves(
            board,
            row,
            col
        );


    render();

}


/* =========================================
   MAKE MOVE
========================================= */

function makeMove(
    fromRow,
    fromCol,
    toRow,
    toCol
) {

    if (gameOver) {
        return;
    }


    const piece =
        board[fromRow][fromCol];


    if (!piece) {
        return;
    }


    const color =
        piece[0];

    const type =
        piece[1];


    const target =
        board[toRow][toCol];


    let capturedPiece =
        target;


    /* EN PASSANT */

    if (
        type === "p" &&
        !target &&
        fromCol !== toCol
    ) {

        const capturedRow =
            color === "w"
                ? toRow + 1
                : toRow - 1;


        capturedPiece =
            board[capturedRow][toCol];


        board[capturedRow][toCol] =
            null;

    }


    /* CAPTURE */

    if (capturedPiece) {

        captured[color].push(
            capturedPiece
        );

    }


    /* HALF MOVE CLOCK */

    if (
        type === "p" ||
        capturedPiece
    ) {

        halfmoveClock = 0;

    }
    else {

        halfmoveClock++;

    }


    /* MOVE */

    board[toRow][toCol] =
        piece;

    board[fromRow][fromCol] =
        null;


    /* CASTLING */

    if (
        type === "k" &&
        Math.abs(
            toCol - fromCol
        ) === 2
    ) {

        const rookFromCol =
            toCol > fromCol
                ? 7
                : 0;


        const rookToCol =
            toCol > fromCol
                ? 5
                : 3;


        board[toRow][rookToCol] =
            board[toRow][rookFromCol];


        board[toRow][rookFromCol] =
            null;

    }


    updateCastlingRights(
        piece,
        fromRow,
        fromCol,
        toRow,
        toCol,
        target
    );


    /* EN PASSANT TARGET */

    enPassantTarget = null;


    if (
        type === "p" &&
        Math.abs(
            toRow - fromRow
        ) === 2
    ) {

        enPassantTarget = {

            row:
                (fromRow + toRow) / 2,

            col:
                fromCol

        };

    }


    /* LAST MOVE */

    lastMove = {

        from: {
            row: fromRow,
            col: fromCol
        },

        to: {
            row: toRow,
            col: toCol
        }

    };


    /* PROMOTION */

    if (
        type === "p" &&
        (
            toRow === 0 ||
            toRow === 7
        )
    ) {

        pendingPromotion = {

            row: toRow,

            col: toCol,

            color

        };


        promotionElement.classList.remove(
            "hidden"
        );


        render();

        return;

    }


    const notation =
        createNotation(
            piece,
            fromRow,
            fromCol,
            toRow,
            toCol,
            target
        );


    finishMove(notation);

}


/* =========================================
   FINISH MOVE
========================================= */

function finishMove(notation) {

    moveHistory.push({

        color: turn,

        notation

    });


    turn =
        turn === "w"
            ? "b"
            : "w";


    selected = null;

    legalMoves = [];


    positionHistory[
        getPositionKey(board)
    ] =
        (
            positionHistory[
                getPositionKey(board)
            ] || 0
        ) + 1;


    checkGameState();

    render();


    /* BOT */

    if (
        !gameOver &&
        gameMode !== "pvp" &&
        turn === BOT_COLOR
    ) {

        botMove();

    }

}


/* =========================================
   PROMOTION
========================================= */

document
    .querySelectorAll(
        ".promotion-buttons button"
    )
    .forEach(button => {

        button.addEventListener(
            "click",
            () => {

                if (!pendingPromotion) {
                    return;
                }


                const type =
                    button.dataset.piece;


                const {
                    row,
                    col,
                    color
                } = pendingPromotion;


                board[row][col] =
                    color + type;


                pendingPromotion = null;


                promotionElement.classList.add(
                    "hidden"
                );


                halfmoveClock = 0;


                const files =
                    "abcdefgh";


                const notation =
                    `${files[col]}${8 - row}=${type.toUpperCase()}`;


                moveHistory.push({

                    color: turn,

                    notation

                });


                turn =
                    turn === "w"
                        ? "b"
                        : "w";


                selected = null;

                legalMoves = [];


                positionHistory[
                    getPositionKey(board)
                ] =
                    (
                        positionHistory[
                            getPositionKey(board)
                        ] || 0
                    ) + 1;


                checkGameState();

                render();


                if (
                    !gameOver &&
                    gameMode !== "pvp" &&
                    turn === BOT_COLOR
                ) {

                    botMove();

                }

            }
        );

    });


/* =========================================
   LEGAL MOVES
========================================= */

function getLegalMoves(
    position,
    row,
    col
) {

    const piece =
        position[row][col];


    if (!piece) {
        return [];
    }


    const color =
        piece[0];


    const pseudo =
        getPseudoMoves(
            position,
            row,
            col
        );


    return pseudo.filter(move => {

        const copy =
            cloneBoard(position);


        applyMoveToCopy(
            copy,
            row,
            col,
            move.row,
            move.col
        );


        return !isKingInCheck(
            copy,
            color
        );

    });

}


/* =========================================
   PSEUDO MOVES
========================================= */

function getPseudoMoves(
    position,
    row,
    col
) {

    const piece =
        position[row][col];


    if (!piece) {
        return [];
    }


    const color =
        piece[0];

    const type =
        piece[1];

    const enemy =
        color === "w"
            ? "b"
            : "w";


    const moves = [];


    function add(r, c) {

        if (!inside(r, c)) {
            return;
        }


        const target =
            position[r][c];


        if (!target) {

            moves.push({
                row: r,
                col: c
            });

        }
        else if (
            target[0] === enemy &&
            target[1] !== "k"
        ) {

            moves.push({
                row: r,
                col: c
            });

        }

    }


    function slide(directions) {

        for (
            const [dr, dc]
            of directions
        ) {

            let r =
                row + dr;

            let c =
                col + dc;


            while (
                inside(r, c)
            ) {

                const target =
                    position[r][c];


                if (!target) {

                    moves.push({
                        row: r,
                        col: c
                    });

                }
                else {

                    if (
                        target[0] === enemy &&
                        target[1] !== "k"
                    ) {

                        moves.push({
                            row: r,
                            col: c
                        });

                    }

                    break;

                }


                r += dr;

                c += dc;

            }

        }

    }


    /* PAWN */

    if (type === "p") {

        const direction =
            color === "w"
                ? -1
                : 1;


        const startRow =
            color === "w"
                ? 6
                : 1;


        const oneRow =
            row + direction;


        if (
            inside(oneRow, col) &&
            !position[oneRow][col]
        ) {

            moves.push({
                row: oneRow,
                col
            });


            const twoRow =
                row + direction * 2;


            if (
                row === startRow &&
                inside(twoRow, col) &&
                !position[twoRow][col]
            ) {

                moves.push({
                    row: twoRow,
                    col
                });

            }

        }


        for (
            const dc of [-1, 1]
        ) {

            const r =
                row + direction;

            const c =
                col + dc;


            if (!inside(r, c)) {
                continue;
            }


            const target =
                position[r][c];


            if (
                target &&
                target[0] === enemy &&
                target[1] !== "k"
            ) {

                moves.push({
                    row: r,
                    col: c
                });

            }


            /* EN PASSANT */

            if (
                enPassantTarget &&
                enPassantTarget.row === r &&
                enPassantTarget.col === c
            ) {

                moves.push({
                    row: r,
                    col: c
                });

            }

        }

    }


    /* KNIGHT */

    if (type === "n") {

        const jumps = [

            [-2,-1],
            [-2,1],

            [-1,-2],
            [-1,2],

            [1,-2],
            [1,2],

            [2,-1],
            [2,1]

        ];


        jumps.forEach(
            ([dr, dc]) => {

                add(
                    row + dr,
                    col + dc
                );

            }
        );

    }


    /* BISHOP */

    if (type === "b") {

        slide([

            [-1,-1],
            [-1,1],

            [1,-1],
            [1,1]

        ]);

    }


    /* ROOK */

    if (type === "r") {

        slide([

            [-1,0],
            [1,0],

            [0,-1],
            [0,1]

        ]);

    }


    /* QUEEN */

    if (type === "q") {

        slide([

            [-1,-1],
            [-1,1],

            [1,-1],
            [1,1],

            [-1,0],
            [1,0],

            [0,-1],
            [0,1]

        ]);

    }


    /* KING */

    if (type === "k") {

        for (
            let dr = -1;
            dr <= 1;
            dr++
        ) {

            for (
                let dc = -1;
                dc <= 1;
                dc++
            ) {

                if (
                    dr === 0 &&
                    dc === 0
                ) {
                    continue;
                }


                add(
                    row + dr,
                    col + dc
                );

            }

        }


        addCastlingMoves(
            position,
            row,
            col,
            color,
            moves
        );

    }


    return moves;

}


/* =========================================
   CASTLING
========================================= */

function addCastlingMoves(
    position,
    row,
    col,
    color,
    moves
) {

    const homeRow =
        color === "w"
            ? 7
            : 0;


    if (
        row !== homeRow ||
        col !== 4
    ) {
        return;
    }


    if (
        isKingInCheck(
            position,
            color
        )
    ) {
        return;
    }


    /* KING SIDE */

    if (
        castlingRights[color].k &&
        position[homeRow][5] === null &&
        position[homeRow][6] === null &&
        position[homeRow][7] === color + "r"
    ) {

        const test =
            cloneBoard(position);


        test[homeRow][5] =
            test[homeRow][4];

        test[homeRow][4] =
            null;


        if (
            !isKingInCheck(
                test,
                color
            )
        ) {

            test[homeRow][6] =
                test[homeRow][5];

            test[homeRow][5] =
                null;


            if (
                !isKingInCheck(
                    test,
                    color
                )
            ) {

                moves.push({
                    row: homeRow,
                    col: 6
                });

            }

        }

    }


    /* QUEEN SIDE */

    if (
        castlingRights[color].q &&
        position[homeRow][1] === null &&
        position[homeRow][2] === null &&
        position[homeRow][3] === null &&
        position[homeRow][0] === color + "r"
    ) {

        const test =
            cloneBoard(position);


        test[homeRow][3] =
            test[homeRow][4];

        test[homeRow][4] =
            null;


        if (
            !isKingInCheck(
                test,
                color
            )
        ) {

            test[homeRow][2] =
                test[homeRow][3];

            test[homeRow][3] =
                null;


            if (
                !isKingInCheck(
                    test,
                    color
                )
            ) {

                moves.push({
                    row: homeRow,
                    col: 2
                });

            }

        }

    }

}


/* =========================================
   CASTLING RIGHTS
========================================= */

function updateCastlingRights(
    piece,
    fromRow,
    fromCol,
    toRow,
    toCol,
    target
) {

    const color =
        piece[0];

    const type =
        piece[1];


    if (type === "k") {

        castlingRights[color].k =
            false;

        castlingRights[color].q =
            false;

    }


    if (type === "r") {

        if (
            color === "w" &&
            fromRow === 7 &&
            fromCol === 0
        ) {

            castlingRights.w.q =
                false;

        }


        if (
            color === "w" &&
            fromRow === 7 &&
            fromCol === 7
        ) {

            castlingRights.w.k =
                false;

        }


        if (
            color === "b" &&
            fromRow === 0 &&
            fromCol === 0
        ) {

            castlingRights.b.q =
                false;

        }


        if (
            color === "b" &&
            fromRow === 0 &&
            fromCol === 7
        ) {

            castlingRights.b.k =
                false;

        }

    }


    if (
        target &&
        target[1] === "r"
    ) {

        if (
            toRow === 7 &&
            toCol === 0
        ) {

            castlingRights.w.q =
                false;

        }


        if (
            toRow === 7 &&
            toCol === 7
        ) {

            castlingRights.w.k =
                false;

        }


        if (
            toRow === 0 &&
            toCol === 0
        ) {

            castlingRights.b.q =
                false;

        }


        if (
            toRow === 0 &&
            toCol === 7
        ) {

            castlingRights.b.k =
                false;

        }

    }

}


/* =========================================
   APPLY MOVE COPY
========================================= */

function applyMoveToCopy(
    position,
    fromRow,
    fromCol,
    toRow,
    toCol
) {

    const piece =
        position[fromRow][fromCol];


    if (!piece) {
        return;
    }


    const color =
        piece[0];

    const type =
        piece[1];


    if (
        type === "p" &&
        !position[toRow][toCol] &&
        fromCol !== toCol
    ) {

        const capturedRow =
            color === "w"
                ? toRow + 1
                : toRow - 1;


        position[capturedRow][toCol] =
            null;

    }


    position[toRow][toCol] =
        piece;

    position[fromRow][fromCol] =
        null;


    if (
        type === "k" &&
        Math.abs(
            toCol - fromCol
        ) === 2
    ) {

        const rookFrom =
            toCol > fromCol
                ? 7
                : 0;


        const rookTo =
            toCol > fromCol
                ? 5
                : 3;


        position[toRow][rookTo] =
            position[toRow][rookFrom];


        position[toRow][rookFrom] =
            null;

    }

}


/* =========================================
   KING CHECK
========================================= */

function isKingInCheck(
    position,
    color
) {

    let kingRow = -1;

    let kingCol = -1;


    for (
        let row = 0;
        row < 8;
        row++
    ) {

        for (
            let col = 0;
            col < 8;
            col++
        ) {

            if (
                position[row][col] ===
                color + "k"
            ) {

                kingRow = row;

                kingCol = col;

                break;

            }

        }


        if (kingRow !== -1) {
            break;
        }

    }


    if (kingRow === -1) {
        return true;
    }


    return isSquareAttacked(
        position,
        kingRow,
        kingCol,
        color === "w"
            ? "b"
            : "w"
    );

}


/* =========================================
   ATTACKED SQUARE
========================================= */

function isSquareAttacked(
    position,
    row,
    col,
    attacker
) {

    /* PAWN */

    const pawnDirection =
        attacker === "w"
            ? 1
            : -1;


    for (
        const dc of [-1, 1]
    ) {

        const r =
            row + pawnDirection;

        const c =
            col + dc;


        if (
            inside(r, c) &&
            position[r][c] ===
            attacker + "p"
        ) {

            return true;

        }

    }


    /* KNIGHT */

    const knightMoves = [

        [-2,-1],
        [-2,1],

        [-1,-2],
        [-1,2],

        [1,-2],
        [1,2],

        [2,-1],
        [2,1]

    ];


    for (
        const [dr, dc]
        of knightMoves
    ) {

        const r =
            row + dr;

        const c =
            col + dc;


        if (
            inside(r, c) &&
            position[r][c] ===
            attacker + "n"
        ) {

            return true;

        }

    }


    /* BISHOP / QUEEN */

    const diagonalDirections = [

        [-1,-1],
        [-1,1],

        [1,-1],
        [1,1]

    ];


    for (
        const [dr, dc]
        of diagonalDirections
    ) {

        let r =
            row + dr;

        let c =
            col + dc;


        while (
            inside(r, c)
        ) {

            const piece =
                position[r][c];


            if (piece) {

                if (
                    piece[0] === attacker &&
                    (
                        piece[1] === "b" ||
                        piece[1] === "q"
                    )
                ) {

                    return true;

                }

                break;

            }


            r += dr;

            c += dc;

        }

    }


    /* ROOK / QUEEN */

    const straightDirections = [

        [-1,0],
        [1,0],

        [0,-1],
        [0,1]

    ];


    for (
        const [dr, dc]
        of straightDirections
    ) {

        let r =
            row + dr;

        let c =
            col + dc;


        while (
            inside(r, c)
        ) {

            const piece =
                position[r][c];


            if (piece) {

                if (
                    piece[0] === attacker &&
                    (
                        piece[1] === "r" ||
                        piece[1] === "q"
                    )
                ) {

                    return true;

                }

                break;

            }


            r += dr;

            c += dc;

        }

    }


    /* KING */

    for (
        let dr = -1;
        dr <= 1;
        dr++
    ) {

        for (
            let dc = -1;
            dc <= 1;
            dc++
        ) {

            if (
                dr === 0 &&
                dc === 0
            ) {
                continue;
            }


            const r =
                row + dr;

            const c =
                col + dc;


            if (
                inside(r, c) &&
                position[r][c] ===
                attacker + "k"
            ) {

                return true;

            }

        }

    }


    return false;

}


/* =========================================
   CHECK GAME STATE
========================================= */

function checkGameState() {

    const legal =
        getAllLegalMoves(
            board,
            turn
        );


    const check =
        isKingInCheck(
            board,
            turn
        );


    /* MAT */

    if (
        legal.length === 0 &&
        check
    ) {

        gameOver = true;

        const winner =
            turn === "w"
                ? "Qora"
                : "Oq";


        showGameOver(
            "🏆",
            `${winner} yutdi!`,
            "MAT! Shoh qochadigan joy topolmadi."
        );


        return;

    }


    /* PAT */

    if (
        legal.length === 0 &&
        !check
    ) {

        gameOver = true;


        showGameOver(
            "🤝",
            "Durang!",
            "PAT — yurish mumkin emas, lekin shoh shaxda emas."
        );


        return;

    }


    /* ONLY KINGS */

    if (onlyKingsRemain()) {

        gameOver = true;


        showGameOver(
            "🤝",
            "Durang!",
            "Doska ustida faqat ikkita qirol qoldi."
        );


        return;

    }


    /* THREEFOLD */

    const key =
        getPositionKey(board);


    if (
        positionHistory[key] >= 3
    ) {

        gameOver = true;


        showGameOver(
            "🔁",
            "Durang!",
            "Bir xil pozitsiya 3 marta takrorlandi."
        );


        return;

    }


    /* 50 MOVE RULE */

    if (
        halfmoveClock >= 100
    ) {

        gameOver = true;


        showGameOver(
            "🤝",
            "Durang!",
            "50 yurish davomida piyoda yurilmadi va figura olinmadi."
        );


        return;

    }

}


/* =========================================
   GAME OVER WINDOW
========================================= */

function showGameOver(
    icon,
    title,
    text
) {

    gameOverIcon.textContent =
        icon;

    gameOverTitle.textContent =
        title;

    gameOverText.textContent =
        text;

    gameOverElement.classList.remove(
        "hidden"
    );

}


/* =========================================
   ONLY KINGS
========================================= */

function onlyKingsRemain() {

    let pieces = [];


    for (
        let row = 0;
        row < 8;
        row++
    ) {

        for (
            let col = 0;
            col < 8;
            col++
        ) {

            if (board[row][col]) {

                pieces.push(
                    board[row][col]
                );

            }

        }

    }


    return (
        pieces.length === 2 &&
        pieces.every(
            piece =>
                piece[1] === "k"
        )
    );

}


/* =========================================
   ALL LEGAL MOVES
========================================= */

function getAllLegalMoves(
    position,
    color
) {

    const result = [];


    for (
        let row = 0;
        row < 8;
        row++
    ) {

        for (
            let col = 0;
            col < 8;
            col++
        ) {

            const piece =
                position[row][col];


            if (
                piece &&
                piece[0] === color
            ) {

                const moves =
                    getLegalMoves(
                        position,
                        row,
                        col
                    );


                moves.forEach(
                    move => {

                        result.push({

                            from: {
                                row,
                                col
                            },

                            to: {
                                row: move.row,
                                col: move.col
                            }

                        });

                    }
                );

            }

        }

    }


    return result;

}


/* =========================================
   CHECK VISUAL
========================================= */

function markCheck() {

    if (
        !isKingInCheck(
            board,
            turn
        )
    ) {

        return;

    }


    let kingRow = -1;

    let kingCol = -1;


    for (
        let row = 0;
        row < 8;
        row++
    ) {

        for (
            let col = 0;
            col < 8;
            col++
        ) {

            if (
                board[row][col] ===
                turn + "k"
            ) {

                kingRow = row;

                kingCol = col;

            }

        }

    }


    if (kingRow !== -1) {

        const index =
            kingRow * 8 +
            kingCol;


        boardElement
            .children[index]
            .classList
            .add("check");

    }

}


/* =========================================
   STATUS
========================================= */

function updateStatus() {

    if (gameOver) {
        return;
    }


    const check =
        isKingInCheck(
            board,
            turn
        );


    if (check) {

        statusElement.textContent =
            `⚠ ${
                turn === "w"
                    ? "Oq"
                    : "Qora"
            } shax ostida!`;

    }
    else {

        statusElement.textContent =
            `${
                turn === "w"
                    ? "Oq"
                    : "Qora"
            } yuradi`;

    }


    turnElement.textContent =
        turn === "w"
            ? "Oq"
            : "Qora";

}


/* =========================================
   NOTATION
========================================= */

function createNotation(
    piece,
    fromRow,
    fromCol,
    toRow,
    toCol,
    target
) {

    const type =
        piece[1];


    const files =
        "abcdefgh";


    let notation = "";


    if (type !== "p") {

        notation +=
            type.toUpperCase();

    }


    if (
        type === "p" &&
        target
    ) {

        notation +=
            files[fromCol];

    }


    if (target) {

        notation += "x";

    }


    notation +=
        files[toCol] +
        (8 - toRow);


    return notation;

}


/* =========================================
   RENDER MOVES
========================================= */

function renderMoves() {

    movesElement.innerHTML = "";


    for (
        let i = 0;
        i < moveHistory.length;
        i += 2
    ) {

        const row =
            document.createElement(
                "div"
            );


        row.className =
            "move-row";


        const number =
            document.createElement(
                "span"
            );


        number.className =
            "move-number";


        number.textContent =
            `${Math.floor(i / 2) + 1}.`;


        const white =
            document.createElement(
                "span"
            );


        white.className =
            "move-white";


        white.textContent =
            moveHistory[i]?.notation ||
            "";


        const black =
            document.createElement(
                "span"
            );


        black.className =
            "move-black";


        black.textContent =
            moveHistory[i + 1]?.notation ||
            "";


        row.append(
            number,
            white,
            black
        );


        movesElement.appendChild(
            row
        );

    }


    movesElement.scrollTop =
        movesElement.scrollHeight;

}


/* =========================================
   CAPTURED
========================================= */

function renderCaptured() {

    blackCapturedElement.textContent =
        captured.w
            .map(
                piece =>
                    PIECES[piece[0]][piece[1]]
            )
            .join(" ");


    whiteCapturedElement.textContent =
        captured.b
            .map(
                piece =>
                    PIECES[piece[0]][piece[1]]
            )
            .join(" ");

}


/* =========================================
   POSITION KEY
========================================= */

function getPositionKey(position) {

    const pieces =
        position
            .map(row =>
                row.join(",")
            )
            .join("/");


    const rights =
        JSON.stringify(
            castlingRights
        );


    const ep =
        enPassantTarget
            ? `${enPassantTarget.row},${enPassantTarget.col}`
            : "-";


    return (
        pieces +
        "|" +
        turn +
        "|" +
        rights +
        "|" +
        ep
    );

}


/* =========================================
   CLONE
========================================= */

function cloneBoard(position) {

    return position.map(
        row => [...row]
    );

}


/* =========================================
   INSIDE
========================================= */

function inside(row, col) {

    return (
        row >= 0 &&
        row < 8 &&
        col >= 0 &&
        col < 8
    );

}


/* =========================================
   BOT MOVE
========================================= */

function botMove() {

    if (
        gameOver ||
        gameMode === "pvp" ||
        turn !== BOT_COLOR
    ) {

        return;

    }


    botThinking = true;


    setTimeout(() => {

        const moves =
            getAllLegalMoves(
                board,
                BOT_COLOR
            );


        if (!moves.length) {

            botThinking = false;

            return;

        }


        let chosen;


        if (gameMode === "easy") {

            chosen =
                chooseEasyMove(
                    moves
                );

        }
        else {

            chosen =
                chooseHardMove(
                    moves
                );

        }


        botThinking = false;


        makeMove(
            chosen.from.row,
            chosen.from.col,
            chosen.to.row,
            chosen.to.col
        );


    }, 450);

}


/* =========================================
   EASY BOT
========================================= */

function chooseEasyMove(moves) {

    const captures =
        moves.filter(move => {

            return !!board[
                move.to.row
            ][
                move.to.col
            ];

        });


    if (
        captures.length &&
        Math.random() < 0.75
    ) {

        return captures[
            Math.floor(
                Math.random() *
                captures.length
            )
        ];

    }


    return moves[
        Math.floor(
            Math.random() *
            moves.length
        )
    ];

}


/* =========================================
   HARD BOT
========================================= */

function chooseHardMove(moves) {

    let bestScore =
        -Infinity;

    let bestMoves = [];


    for (
        const move of moves
    ) {

        const copy =
            cloneBoard(board);


        const movingPiece =
            copy[
                move.from.row
            ][
                move.from.col
            ];


        const target =
            copy[
                move.to.row
            ][
                move.to.col
            ];


        applyMoveToCopy(
            copy,
            move.from.row,
            move.from.col,
            move.to.row,
            move.to.col
        );


        let score = 0;


        /* CAPTURE VALUE */

        if (target) {

            score +=
                PIECE_VALUES[
                    target[1]
                ] * 1.5;

        }


        /* CHECK */

        if (
            isKingInCheck(
                copy,
                "w"
            )
        ) {

            score += 70;

        }


        /* CENTER */

        const centerDistance =
            Math.abs(
                3.5 -
                move.to.col
            ) +
            Math.abs(
                3.5 -
                move.to.row
            );


        score +=
            (7 - centerDistance) * 3;


        /* PIECE SAFETY */

        if (
            isSquareAttacked(
                copy,
                move.to.row,
                move.to.col,
                "w"
            )
        ) {

            score -=
                PIECE_VALUES[
                    movingPiece[1]
                ] * .25;

        }


        /* SMALL RANDOM */

        score +=
            Math.random() * 8;


        if (
            score > bestScore
        ) {

            bestScore = score;

            bestMoves = [move];

        }
        else if (
            Math.abs(
                score - bestScore
            ) < 0.01
        ) {

            bestMoves.push(
                move
            );

        }

    }


    return bestMoves[
        Math.floor(
            Math.random() *
            bestMoves.length
        )
    ];

}


/* =========================================
   GAME MODE BUTTONS
========================================= */

document
    .querySelectorAll(
        ".mode-button"
    )
    .forEach(button => {

        button.addEventListener(
            "click",
            () => {

                document
                    .querySelectorAll(
                        ".mode-button"
                    )
                    .forEach(btn =>
                        btn.classList.remove(
                            "active"
                        )
                    );


                button.classList.add(
                    "active"
                );


                gameMode =
                    button.dataset.mode;


                newGame();

            }
        );

    });


/* =========================================
   NEW GAME BUTTON
========================================= */

newGameButton.addEventListener(
    "click",
    newGame
);


gameOverNewGame.addEventListener(
    "click",
    newGame
);


/* =========================================
   START
========================================= */

newGame();