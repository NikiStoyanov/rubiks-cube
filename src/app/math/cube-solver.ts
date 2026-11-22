import { CubeState, StandardMove, CornerPiece, EdgePiece } from '../types/cube';
import { RubikGroupAlgebra } from './group-algebra';

export interface SolverStage {
  stageNumber: number; // 1 to 7
  stageId: string;
  nameBg: string;
  nameEn: string;
  goalBg: string;
  goalEn: string;
  moves: StandardMove[];
  algoString: string;
  stateAfter: CubeState;
  explanationBg: string;
  explanationEn: string;
}

export interface SolveResult {
  isAlreadySolved: boolean;
  isValid: boolean;
  errorBg?: string;
  errorEn?: string;
  totalMoves: number;
  stages: SolverStage[];
  allMoves: StandardMove[];
  allMovesString: string;
}

/**
 * High-performance, human-friendly Layer-by-Layer (LBL) Rubik's Cube Solver.
 * Solves any solvable physical or scrambled CubeState in 7 standard human phases.
 */
export class CubeSolver {
  private static readonly MOVES_12: StandardMove[] = [
    'U', "U'", 'U2',
    'D', "D'", 'D2',
    'F', "F'", 'F2',
    'B', "B'", 'B2',
    'L', "L'", 'L2',
    'R', "R'", 'R2',
  ];

  /**
   * Solve a given CubeState and return detailed step-by-step human phases.
   */
  static solve(initialState: CubeState): SolveResult {
    // 1. Validate state orbit
    const validation = RubikGroupAlgebra.validateSolutionOrbit(initialState);
    if (!validation.isValidOrbit) {
      const errsBg: string[] = [];
      const errsEn: string[] = [];
      if (!validation.isCornerTwistValid) {
        errsBg.push(`Усукан връх (сума: ${validation.cornerTwistSum} mod 3 ≠ 0)`);
        errsEn.push(`Corner twist sum invalid (${validation.cornerTwistSum} mod 3 ≠ 0)`);
      }
      if (!validation.isEdgeFlipValid) {
        errsBg.push(`Обърнат ръб (сума: ${validation.edgeFlipSum} mod 2 ≠ 0)`);
        errsEn.push(`Edge flip sum invalid (${validation.edgeFlipSum} mod 2 ≠ 0)`);
      }
      if (!validation.isParityValid) {
        errsBg.push(`Грешна четност (върхове: ${validation.cornerParity}, ръбове: ${validation.edgeParity})`);
        errsEn.push(`Parity mismatch (corners: ${validation.cornerParity}, edges: ${validation.edgeParity})`);
      }

      return {
        isAlreadySolved: false,
        isValid: false,
        errorBg: `Кубчето е в невалидна орбита (${errsBg.join(', ')}). Проверете въведените стикери в раздела за персонализирано кубче.`,
        errorEn: `Cube state is in an invalid orbit (${errsEn.join(', ')}). Please verify your sticker inputs.`,
        totalMoves: 0,
        stages: [],
        allMoves: [],
        allMovesString: '',
      };
    }

    if (RubikGroupAlgebra.isIdentity(initialState)) {
      return {
        isAlreadySolved: true,
        isValid: true,
        totalMoves: 0,
        stages: [],
        allMoves: [],
        allMovesString: '',
      };
    }

    let state = RubikGroupAlgebra.cloneState(initialState);
    const stages: SolverStage[] = [];
    const allMoves: StandardMove[] = [];

    // Stage 1: White Cross (Edges 8, 9, 10, 11 on D face)
    const stage1 = this.solveStage1WhiteCross(state);
    if (stage1.moves.length > 0) {
      state = stage1.stateAfter;
      stages.push(stage1);
      allMoves.push(...stage1.moves);
    }

    // Stage 2: First Layer White Corners (Corners 4, 5, 6, 7 on D face)
    const stage2 = this.solveStage2WhiteCorners(state);
    if (stage2.moves.length > 0) {
      state = stage2.stateAfter;
      stages.push(stage2);
      allMoves.push(...stage2.moves);
    }

    // Stage 3: Second Layer Middle Edges (Edges 4, 5, 6, 7 in equatorial layer)
    const stage3 = this.solveStage3SecondLayer(state);
    if (stage3.moves.length > 0) {
      state = stage3.stateAfter;
      stages.push(stage3);
      allMoves.push(...stage3.moves);
    }

    // Stage 4: Top Yellow Cross (Edges on U face oriented)
    const stage4 = this.solveStage4YellowCross(state);
    if (stage4.moves.length > 0) {
      state = stage4.stateAfter;
      stages.push(stage4);
      allMoves.push(...stage4.moves);
    }

    // Stage 5: Align Yellow Cross Edges (R U R' U R U2 R' U)
    const stage5 = this.solveStage5AlignEdges(state);
    if (stage5.moves.length > 0) {
      state = stage5.stateAfter;
      stages.push(stage5);
      allMoves.push(...stage5.moves);
    }

    // Stage 6: Position Yellow Corners (Niklas: U R U' L' U R' U' L)
    const stage6 = this.solveStage6PositionCorners(state);
    if (stage6.moves.length > 0) {
      state = stage6.stateAfter;
      stages.push(stage6);
      allMoves.push(...stage6.moves);
    }

    // Stage 7: Orient Yellow Corners / Final Solve (R' D' R D)
    const stage7 = this.solveStage7OrientCorners(state);
    if (stage7.moves.length > 0) {
      state = stage7.stateAfter;
      stages.push(stage7);
      allMoves.push(...stage7.moves);
    }

    // Optimize move sequence (cancel redundant adjacent moves like U U -> U2, R R' -> '')
    const optimizedMoves = this.compressMoves(allMoves);

    return {
      isAlreadySolved: false,
      isValid: true,
      totalMoves: optimizedMoves.length,
      stages,
      allMoves: optimizedMoves,
      allMovesString: optimizedMoves.join(' '),
    };
  }

  // =========================================================
  // STAGE 1: WHITE CROSS (Edges 8: DF, 9: DR, 10: DB, 11: DL)
  // =========================================================
  private static solveStage1WhiteCross(initialState: CubeState): SolverStage {
    let state = RubikGroupAlgebra.cloneState(initialState);
    const moves: StandardMove[] = [];
    const targetEdges = [8, 9, 10, 11]; // DF, DR, DB, DL

    for (let i = 0; i < targetEdges.length; i++) {
      const edgeId = targetEdges[i];
      const solvedSoFar = targetEdges.slice(0, i);

      // Check if already in home slot with orientation 0
      const edgePiece = state.edges.find((e) => e.id === edgeId)!;
      if (edgePiece.pos === edgeId && edgePiece.orientation === 0) {
        continue;
      }

      // Find BFS path to place this edge while preserving previously placed edges
      const path = this.findBfsForCross(state, edgeId, solvedSoFar);
      for (const m of path) {
        state = RubikGroupAlgebra.applyMove(state, m);
        moves.push(m);
      }
    }

    return {
      stageNumber: 1,
      stageId: 'white_cross',
      nameBg: 'Стъпка 1: Бял Кръст',
      nameEn: 'Step 1: The White Cross',
      goalBg: 'Подреждане на 4-те бели ръба на долната страна (D) със съвпадащи странични центрове.',
      goalEn: 'Arrange the 4 white edges on bottom face (D) with matching lateral centers.',
      moves: this.compressMoves(moves),
      algoString: this.compressMoves(moves).join(' '),
      stateAfter: state,
      explanationBg: 'Поставя 4-те бели ръба около долния бял център (D), като подравнява страничния цвят на всеки ръб със съседния страничен център (Зелен, Червен, Син, Оранжев).',
      explanationEn: 'Places the 4 white edges around the bottom white center (D), matching each lateral color with its adjacent side center (Green, Red, Blue, Orange).',
    };
  }

  private static findBfsForCross(
    startState: CubeState,
    targetEdgeId: number,
    preservedEdges: number[]
  ): StandardMove[] {
    const queue: { state: CubeState; path: StandardMove[] }[] = [{ state: startState, path: [] }];
    const maxDepth = 5;

    while (queue.length > 0) {
      const current = queue.shift()!;
      if (current.path.length > maxDepth) break;

      // Check goal condition: targetEdge is at home slot with orientation 0, and all preserved are intact
      const edge = current.state.edges.find((e) => e.id === targetEdgeId)!;
      if (edge.pos === targetEdgeId && edge.orientation === 0) {
        const allPreservedIntact = preservedEdges.every((id) => {
          const p = current.state.edges.find((e) => e.id === id)!;
          return p.pos === id && p.orientation === 0;
        });

        if (allPreservedIntact) {
          return current.path;
        }
      }

      if (current.path.length < maxDepth) {
        const lastFace = current.path.length > 0 ? current.path[current.path.length - 1][0] : null;

        for (const m of this.MOVES_12) {
          const face = m[0];
          if (face === lastFace) continue; // Avoid redundant face turns

          const nextState = RubikGroupAlgebra.applyMove(current.state, m);
          queue.push({ state: nextState, path: [...current.path, m] });
        }
      }
    }

    return [];
  }

  // =========================================================
  // STAGE 2: FIRST LAYER CORNERS (Corners 4: DFL, 5: DFR, 6: DBR, 7: DBL)
  // =========================================================
  private static solveStage2WhiteCorners(initialState: CubeState): SolverStage {
    let state = RubikGroupAlgebra.cloneState(initialState);
    const moves: StandardMove[] = [];
    const targetCorners = [
      { id: 4, slotPos: 4, topSlot: 0, trigger: "L' U' L U" },   // DFL
      { id: 5, slotPos: 5, topSlot: 1, trigger: "R U R' U'" },       // DFR
      { id: 6, slotPos: 6, topSlot: 2, trigger: "R' U' R U" },     // DBR
      { id: 7, slotPos: 7, topSlot: 3, trigger: "L U L' U'" },       // DBL
    ];

    for (const tc of targetCorners) {
      let corner = state.corners.find((c) => c.id === tc.id)!;
      if (corner.pos === tc.slotPos && corner.orientation === 0) continue;

      // If corner is stuck in bottom layer (pos 4..7), pop it up to top layer
      if (corner.pos >= 4) {
        const popSlot = targetCorners.find((x) => x.slotPos === corner.pos);
        if (popSlot) {
          const popMoves = RubikGroupAlgebra.parseAlgorithm(popSlot.trigger);
          for (const m of popMoves) {
            state = RubikGroupAlgebra.applyMove(state, m);
            moves.push(m);
          }
        }
      }

      // Now corner is in top layer (pos 0..3). Rotate U until it is directly above tc.topSlot
      corner = state.corners.find((c) => c.id === tc.id)!;
      while (corner.pos !== tc.topSlot) {
        state = RubikGroupAlgebra.applyMove(state, 'U');
        moves.push('U');
        corner = state.corners.find((c) => c.id === tc.id)!;
      }

      // Apply trigger 1 to 5 times until corner is in place with orientation 0
      let guard = 0;
      const triggerMoves = RubikGroupAlgebra.parseAlgorithm(tc.trigger);
      while ((corner.pos !== tc.slotPos || corner.orientation !== 0) && guard < 6) {
        for (const m of triggerMoves) {
          state = RubikGroupAlgebra.applyMove(state, m);
          moves.push(m);
        }
        corner = state.corners.find((c) => c.id === tc.id)!;
        guard++;
      }
    }

    return {
      stageNumber: 2,
      stageId: 'first_layer_corners',
      nameBg: 'Стъпка 2: Бели Върхове (Първи Слой)',
      nameEn: 'Step 2: First Layer White Corners',
      goalBg: 'Поставяне на 4-те бели върха на техните позиции, завършвайки целия първи слой.',
      goalEn: 'Slot all 4 white corners into place, solving the entire first layer.',
      moves: this.compressMoves(moves),
      algoString: this.compressMoves(moves).join(' '),
      stateAfter: state,
      explanationBg: 'Използва десни/леви тригери [R, U], за да вмъкне 4-те бели ъгъла с бяло надолу — завършва изцяло бялата основа и първия долен пръстен, без да разваля белия кръст.',
      explanationEn: 'Applies [R, U] corner triggers to insert all 4 white corners with white facing down, completing the white base and first layer without breaking the cross.',
    };
  }

  // =========================================================
  // STAGE 3: SECOND LAYER (Middle Equatorial Edges: 4: FL, 5: FR, 6: BR, 7: BL)
  // =========================================================
  private static solveStage3SecondLayer(initialState: CubeState): SolverStage {
    let state = RubikGroupAlgebra.cloneState(initialState);
    const moves: StandardMove[] = [];
    const middleEdges = [
      { id: 4, name: 'FL', homePos: 4 },
      { id: 5, name: 'FR', homePos: 5 },
      { id: 6, name: 'BR', homePos: 6 },
      { id: 7, name: 'BL', homePos: 7 },
    ];

    // Right and Left insertion algorithms from Front:
    // Right insertion into FR: U R U' R' U' F' U F
    // Left insertion into FL: U' L' U L U F U' F'
    const slotEjections: Record<number, string> = {
      5: "U R U' R' U' F' U F", // FR
      4: "U' L' U L U F U' F'", // FL
      6: "U B U' B' U' R' U R", // BR
      7: "U' B' U B U L U' L'", // BL
    };

    for (let pass = 0; pass < 16; pass++) {
      let allDone = middleEdges.every((me) => {
        const e = state.edges.find((x) => x.id === me.id)!;
        return e.pos === me.homePos && e.orientation === 0;
      });
      if (allDone) break;

      // Check if any middle edge is in top layer (pos 0..3)
      const inTop = middleEdges.find((me) => {
        const e = state.edges.find((x) => x.id === me.id)!;
        return e.pos <= 3;
      });

      let inserted = false;
      if (inTop) {
        const insertion = this.findMiddleEdgeInsertion(state, inTop.id, middleEdges);
        if (insertion) {
          for (const m of insertion) {
            state = RubikGroupAlgebra.applyMove(state, m);
            moves.push(m);
          }
          inserted = true;
        }
      }

      if (!inserted) {
        // A middle edge is stuck in the wrong slot or inverted. Eject the specific wrong slot!
        const wrongSlot = [4, 5, 6, 7].find((pos) => {
          const e = state.edges.find((x) => x.pos === pos)!;
          return e.id !== pos || e.orientation !== 0;
        });

        const ejectAlg = wrongSlot ? slotEjections[wrongSlot] : slotEjections[5];
        const ejectMoves = RubikGroupAlgebra.parseAlgorithm(ejectAlg);
        for (const m of ejectMoves) {
          state = RubikGroupAlgebra.applyMove(state, m);
          moves.push(m);
        }
      }
    }

    return {
      stageNumber: 3,
      stageId: 'second_layer_edges',
      nameBg: 'Стъпка 3: Втори Слой (Средни Ръбове)',
      nameEn: 'Step 3: Second Layer (Middle Edges)',
      goalBg: 'Вмъкване на 4-те средни ръба (FR, FL, BR, BL) за пълно нареждане на двата долни слоя (F2L).',
      goalEn: 'Slot all 4 equatorial middle edges to complete the first two layers (F2L).',
      moves: this.compressMoves(moves),
      algoString: this.compressMoves(moves).join(' '),
      stateAfter: state,
      explanationBg: 'Вмъква 4-те нежълти ръба от горния слой в средния пояс (надясно или наляво в зависимост от горния цвят), завършвайки долните два слоя (F2L) непокътнати.',
      explanationEn: 'Slots the 4 non-yellow equatorial edges from the top layer to the right or left middle slots, completing the bottom two layers (F2L).',
    };
  }

  private static findMiddleEdgeInsertion(
    state: CubeState,
    edgeId: number,
    middleEdges: { id: number; name: string; homePos: number }[]
  ): StandardMove[] | null {
    // Try U rotations (0 to 3) followed by right/left insertions from any of 4 sides
    const candidates = [
      "U R U' R' U' F' U F", // FR
      "U' L' U L U F U' F'", // FL
      "U B U' B' U' R' U R", // BR
      "U' B' U B U L U' L'", // BL
      "U F U' F' U' L' U L", // FL from left
      "U' F' U F U R U' R'", // FR from right
      "U L U' L' U' B' U B", // BL from left
      "U' L' U L U B U' B'", // BL from back
      "U R U' R' U' B' U B", // BR from back
      "U' R' U R U B U' B'", // BR from right
    ];

    const uTurns: StandardMove[][] = [[], ['U'], ['U2'], ["U'"]];

    // Find which middle edges are ALREADY solved in state
    const alreadySolved = middleEdges.filter((me) => {
      const e = state.edges.find((x) => x.id === me.id)!;
      return e.pos === me.homePos && e.orientation === 0;
    });

    for (const ut of uTurns) {
      let testState = state;
      for (const m of ut) testState = RubikGroupAlgebra.applyMove(testState, m);

      for (const cand of candidates) {
        const candMoves = RubikGroupAlgebra.parseAlgorithm(cand);
        let candState = testState;
        for (const cm of candMoves) candState = RubikGroupAlgebra.applyMove(candState, cm);

        const edge = candState.edges.find((e) => e.id === edgeId)!;
        if (edge.pos === edgeId && edge.orientation === 0) {
          // Verify it didn't disrupt first layer (both corners 4..7 and edges 8..11)
          const corners1Ok = candState.corners.slice(4).every((c) => c.pos === c.id && c.orientation === 0);
          const edges1Ok = candState.edges.slice(8).every((e) => e.pos === e.id && e.orientation === 0);

          // Verify it didn't disrupt previously solved middle edges
          const middlePreserved = alreadySolved.every((me) => {
            const e = candState.edges.find((x) => x.id === me.id)!;
            return e.pos === me.homePos && e.orientation === 0;
          });

          if (corners1Ok && edges1Ok && middlePreserved) {
            return [...ut, ...candMoves];
          }
        }
      }
    }

    return null;
  }

  // =========================================================
  // STAGE 4: TOP YELLOW CROSS (Edges on U face oriented)
  // =========================================================
  private static solveStage4YellowCross(initialState: CubeState): SolverStage {
    let state = RubikGroupAlgebra.cloneState(initialState);
    const moves: StandardMove[] = [];
    const algo = RubikGroupAlgebra.parseAlgorithm("F R U R' U' F'");

    for (let guard = 0; guard < 4; guard++) {
      // Edges on U are at pos 0 (UF), 1 (UR), 2 (UB), 3 (UL)
      // Check which ones have orientation === 0 (yellow up)
      const uEdges = [0, 1, 2, 3].map((pos) => {
        const edge = state.edges.find((e) => e.pos === pos)!;
        return { pos, oriented: edge.orientation === 0 };
      });

      const orientedCount = uEdges.filter((e) => e.oriented).length;
      if (orientedCount === 4) break; // Cross solved!

      if (orientedCount === 0) {
        // Dot: execute once to create L-shape
        for (const m of algo) {
          state = RubikGroupAlgebra.applyMove(state, m);
          moves.push(m);
        }
      } else if (orientedCount === 2) {
        // Either line or L-shape
        const oPositions = uEdges.filter((e) => e.oriented).map((e) => e.pos);
        const isOpposite = (oPositions[0] === 0 && oPositions[1] === 2) || (oPositions[0] === 1 && oPositions[1] === 3);

        if (isOpposite) {
          // Line: align horizontally (at 1 and 3: UR and UL)
          if (oPositions.includes(0)) {
            state = RubikGroupAlgebra.applyMove(state, 'U');
            moves.push('U');
          }
          for (const m of algo) {
            state = RubikGroupAlgebra.applyMove(state, m);
            moves.push(m);
          }
        } else {
          // L-shape: align at 9 and 12 o'clock (UB: pos 2 and UL: pos 3)
          while (!uEdges.find((e) => e.pos === 2)!.oriented || !uEdges.find((e) => e.pos === 3)!.oriented) {
            state = RubikGroupAlgebra.applyMove(state, 'U');
            moves.push('U');
            uEdges.forEach((ue) => {
              const edge = state.edges.find((e) => e.pos === ue.pos)!;
              ue.oriented = edge.orientation === 0;
            });
          }
          for (const m of algo) {
            state = RubikGroupAlgebra.applyMove(state, m);
            moves.push(m);
          }
        }
      }
    }

    return {
      stageNumber: 4,
      stageId: 'yellow_cross',
      nameBg: 'Стъпка 4: Горен Жълт Кръст',
      nameEn: 'Step 4: Top Yellow Cross',
      goalBg: 'Ориентиране на 4-те жълти ръба с жълто сочещо нагоре (Точка → L-форма → Линия → Кръст).',
      goalEn: 'Orient the 4 yellow edges so yellow faces upward (Dot → L-shape → Line → Cross).',
      moves: this.compressMoves(moves),
      algoString: this.compressMoves(moves).join(' '),
      stateAfter: state,
      explanationBg: 'Прилага F R U R\' U\' F\' според формата горе (Точка → L-форма на 9 и 12 ч. → Хоризонтална линия), за да образува горния жълт кръст без разваляне на първите два слоя.',
      explanationEn: 'Applies F R U R\' U\' F\' according to top pattern (Dot → 9 & 12 o\'clock L-shape → Horizontal line) to form the top yellow cross preserving F2L.',
    };
  }

  // =========================================================
  // STAGE 5: ALIGN YELLOW CROSS EDGES (R U R' U R U2 R' U)
  // =========================================================
  private static solveStage5AlignEdges(initialState: CubeState): SolverStage {
    let state = RubikGroupAlgebra.cloneState(initialState);
    const moves: StandardMove[] = [];
    const sune = RubikGroupAlgebra.parseAlgorithm("R U R' U R U2 R' U");
    const sunePlain = RubikGroupAlgebra.parseAlgorithm("R U R' U R U2 R'");
    const uTurns: (StandardMove | null)[] = [null, 'U', 'U2', "U'"];

    const isAllEdgesAligned = (st: CubeState): boolean => {
      return [0, 1, 2, 3].every((id) => {
        const e = st.edges.find((x) => x.id === id)!;
        return e.pos === id && e.orientation === 0;
      });
    };

    // Check if a simple U rotation already aligns all 4 edges
    for (const ut of uTurns) {
      let st = state;
      if (ut) st = RubikGroupAlgebra.applyMove(st, ut);
      if (isAllEdgesAligned(st)) {
        if (ut) {
          state = RubikGroupAlgebra.applyMove(state, ut);
          moves.push(ut);
        }
        return {
          stageNumber: 5,
          stageId: 'align_yellow_edges',
          nameBg: 'Стъпка 5: Напасване на Жълтите Ръбове',
          nameEn: 'Step 5: Align Yellow Cross Edges',
          goalBg: 'Съвпадане на страничните цветове на 4-те жълти ръба с техните центрове.',
          goalEn: 'Match side colors of the 4 yellow cross edges with adjacent centers.',
          moves: this.compressMoves(moves),
          algoString: this.compressMoves(moves).join(' '),
          stateAfter: state,
          explanationBg: 'Ръбовете на жълтия кръст вече съвпадат със страничните центрове!',
          explanationEn: 'Yellow cross edges already match their adjacent centers!',
        };
      }
    }

    const algos = [sune, sunePlain];
    let solutionMoves: StandardMove[] | null = null;

    // Depth 1: ut1 + Sune + ut2
    for (const ut1 of uTurns) {
      if (solutionMoves) break;
      for (const algo of algos) {
        if (solutionMoves) break;
        for (const ut2 of uTurns) {
          let st = state;
          if (ut1) st = RubikGroupAlgebra.applyMove(st, ut1);
          for (const m of algo) st = RubikGroupAlgebra.applyMove(st, m);
          if (ut2) st = RubikGroupAlgebra.applyMove(st, ut2);

          if (isAllEdgesAligned(st)) {
            solutionMoves = [];
            if (ut1) solutionMoves.push(ut1);
            solutionMoves.push(...algo);
            if (ut2) solutionMoves.push(ut2);
            break;
          }
        }
      }
    }

    // Depth 2: ut1 + algo1 + ut2 + algo2 + ut3 (for opposite edge swaps or 3-cycles)
    if (!solutionMoves) {
      outer: for (const ut1 of uTurns) {
        let st1 = state;
        if (ut1) st1 = RubikGroupAlgebra.applyMove(st1, ut1);
        for (const algo1 of algos) {
          let stA = st1;
          for (const m of algo1) stA = RubikGroupAlgebra.applyMove(stA, m);
          for (const ut2 of uTurns) {
            let st2 = stA;
            if (ut2) st2 = RubikGroupAlgebra.applyMove(st2, ut2);
            for (const algo2 of algos) {
              let stB = st2;
              for (const m of algo2) stB = RubikGroupAlgebra.applyMove(stB, m);
              for (const ut3 of uTurns) {
                let st3 = stB;
                if (ut3) st3 = RubikGroupAlgebra.applyMove(st3, ut3);
                if (isAllEdgesAligned(st3)) {
                  solutionMoves = [];
                  if (ut1) solutionMoves.push(ut1);
                  solutionMoves.push(...algo1);
                  if (ut2) solutionMoves.push(ut2);
                  solutionMoves.push(...algo2);
                  if (ut3) solutionMoves.push(ut3);
                  break outer;
                }
              }
            }
          }
        }
      }
    }

    if (solutionMoves) {
      for (const m of solutionMoves) {
        state = RubikGroupAlgebra.applyMove(state, m);
        moves.push(m);
      }
    }

    return {
      stageNumber: 5,
      stageId: 'align_yellow_edges',
      nameBg: 'Стъпка 5: Напасване на Жълтите Ръбове',
      nameEn: 'Step 5: Align Yellow Cross Edges',
      goalBg: 'Съвпадане на страничните цветове на 4-те жълти ръба с техните центрове.',
      goalEn: 'Match side colors of the 4 yellow cross edges with adjacent centers.',
      moves: this.compressMoves(moves),
      algoString: this.compressMoves(moves).join(' '),
      stateAfter: state,
      explanationBg: 'Подравнява страничните цветове на жълтия кръст (чрез U и R U R\' U R U2 R\' U), разменяйки съседни или срещуположни ръбове, докато и четирите съвпаднат с центровете под тях.',
      explanationEn: 'Aligns lateral colors of the yellow cross edges (via U turns and R U R\' U R U2 R\' U), swapping adjacent or opposite edges until all 4 match their side centers.',
    };
  }

  // =========================================================
  // STAGE 6: POSITION YELLOW CORNERS (Niklas: U R U' L' U R' U' L)
  // =========================================================
  private static solveStage6PositionCorners(initialState: CubeState): SolverStage {
    let state = RubikGroupAlgebra.cloneState(initialState);
    const moves: StandardMove[] = [];
    const niklasCW = RubikGroupAlgebra.parseAlgorithm("U R U' L' U R' U' L");
    const niklasCCW = RubikGroupAlgebra.parseAlgorithm("L' U R U' L U R'");
    const algos = [niklasCW, niklasCCW];
    const uConjugates: { fwd: StandardMove | null; rev: StandardMove | null }[] = [
      { fwd: null, rev: null },
      { fwd: 'U', rev: "U'" },
      { fwd: 'U2', rev: 'U2' },
      { fwd: "U'", rev: 'U' },
    ];

    const isAllCornersPositioned = (st: CubeState): boolean => {
      return [0, 1, 2, 3].every((id) => {
        const c = st.corners.find((x) => x.id === id)!;
        return c.pos === id;
      });
    };

    if (isAllCornersPositioned(state)) {
      return {
        stageNumber: 6,
        stageId: 'position_yellow_corners',
        nameBg: 'Стъпка 6: Позициониране на Жълтите Върхове',
        nameEn: 'Step 6: Position Yellow Corners',
        goalBg: 'Поставяне на 4-те жълти върха на съответните им места (независимо от ориентацията).',
        goalEn: 'Put the 4 yellow corners into their correct slots (regardless of orientation).',
        moves: [],
        algoString: '',
        stateAfter: state,
        explanationBg: 'Всички жълти върхове са вече на правилните си позиции!',
        explanationEn: 'All yellow corners are already in their correct home slots!',
      };
    }

    let solutionMoves: StandardMove[] | null = null;

    // Depth 1: fwd + algo + rev
    for (const conj of uConjugates) {
      if (solutionMoves) break;
      for (const algo of algos) {
        let st = state;
        if (conj.fwd) st = RubikGroupAlgebra.applyMove(st, conj.fwd);
        for (const m of algo) st = RubikGroupAlgebra.applyMove(st, m);
        if (conj.rev) st = RubikGroupAlgebra.applyMove(st, conj.rev);

        if (isAllCornersPositioned(st)) {
          solutionMoves = [];
          if (conj.fwd) solutionMoves.push(conj.fwd);
          solutionMoves.push(...algo);
          if (conj.rev) solutionMoves.push(conj.rev);
          break;
        }
      }
    }

    // Depth 2: fwd1 + algo1 + rev1 + fwd2 + algo2 + rev2
    if (!solutionMoves) {
      outerCorner: for (const conj1 of uConjugates) {
        let st1 = state;
        if (conj1.fwd) st1 = RubikGroupAlgebra.applyMove(st1, conj1.fwd);
        for (const algo1 of algos) {
          let stA = st1;
          for (const m of algo1) stA = RubikGroupAlgebra.applyMove(stA, m);
          if (conj1.rev) stA = RubikGroupAlgebra.applyMove(stA, conj1.rev);

          for (const conj2 of uConjugates) {
            let st2 = stA;
            if (conj2.fwd) st2 = RubikGroupAlgebra.applyMove(st2, conj2.fwd);
            for (const algo2 of algos) {
              let stB = st2;
              for (const m of algo2) stB = RubikGroupAlgebra.applyMove(stB, m);
              if (conj2.rev) stB = RubikGroupAlgebra.applyMove(stB, conj2.rev);

              if (isAllCornersPositioned(stB)) {
                solutionMoves = [];
                if (conj1.fwd) solutionMoves.push(conj1.fwd);
                solutionMoves.push(...algo1);
                if (conj1.rev) solutionMoves.push(conj1.rev);
                if (conj2.fwd) solutionMoves.push(conj2.fwd);
                solutionMoves.push(...algo2);
                if (conj2.rev) solutionMoves.push(conj2.rev);
                break outerCorner;
              }
            }
          }
        }
      }
    }

    if (solutionMoves) {
      for (const m of solutionMoves) {
        state = RubikGroupAlgebra.applyMove(state, m);
        moves.push(m);
      }
    }

    return {
      stageNumber: 6,
      stageId: 'position_yellow_corners',
      nameBg: 'Стъпка 6: Позициониране на Жълтите Върхове',
      nameEn: 'Step 6: Position Yellow Corners',
      goalBg: 'Поставяне на 4-те жълти върха на съответните им места (независимо от ориентацията).',
      goalEn: 'Put the 4 yellow corners into their correct slots (regardless of orientation).',
      moves: this.compressMoves(moves),
      algoString: this.compressMoves(moves).join(' '),
      stateAfter: state,
      explanationBg: 'Запазва 1 верен ъгъл отпред-вдясно (UFR) и циклира останалите 3 чрез U R U\' L\' U R\' U\' L, докато всеки жълт ъгъл застане в правилния си слот (дори да е завъртян).',
      explanationEn: 'Holds 1 correct corner at UFR and cycles the remaining 3 with U R U\' L\' U R\' U\' L until every corner sits in its home slot (regardless of twist).',
    };
  }

  // =========================================================
  // STAGE 7: ORIENT YELLOW CORNERS / FINAL SOLVE (R' D' R D)
  // =========================================================
  private static solveStage7OrientCorners(initialState: CubeState): SolverStage {
    let state = RubikGroupAlgebra.cloneState(initialState);
    const moves: StandardMove[] = [];

    const isAllCornersOriented = (st: CubeState): boolean => {
      return [0, 1, 2, 3].every((id) => {
        const c = st.corners.find((x) => x.id === id)!;
        return c.pos === id && c.orientation === 0;
      });
    };

    if (isAllCornersOriented(state)) {
      return {
        stageNumber: 7,
        stageId: 'orient_yellow_corners_solved',
        nameBg: 'Стъпка 7: Ориентиране на Жълтите Върхове (Финално Решение)',
        nameEn: 'Step 7: Orient Yellow Corners (Final Solve)',
        goalBg: 'Завъртане на жълтите върхове с жълто нагоре за 100% наредено кубче на Рубик!',
        goalEn: 'Twist yellow corners so yellow faces up, completely solving the Rubik\'s Cube!',
        moves: [],
        algoString: '',
        stateAfter: state,
        explanationBg: 'Кубчето вече е напълно наредено!',
        explanationEn: 'Cube is already completely solved!',
      };
    }

    const rdrd2 = RubikGroupAlgebra.parseAlgorithm("R' D' R D R' D' R D");
    const rdrd4 = RubikGroupAlgebra.parseAlgorithm("R' D' R D R' D' R D R' D' R D R' D' R D");

    // Visit each of the 4 corners at slot pos 1 (UFR)
    for (let i = 0; i < 4; i++) {
      const c = state.corners.find((x) => x.pos === 1)!;
      if (c.orientation === 2) {
        for (const m of rdrd2) {
          state = RubikGroupAlgebra.applyMove(state, m);
          moves.push(m);
        }
      } else if (c.orientation === 1) {
        for (const m of rdrd4) {
          state = RubikGroupAlgebra.applyMove(state, m);
          moves.push(m);
        }
      }
      // Turn U' to bring next corner to slot 1
      state = RubikGroupAlgebra.applyMove(state, "U'");
      moves.push("U'");
    }

    return {
      stageNumber: 7,
      stageId: 'orient_yellow_corners_solved',
      nameBg: 'Стъпка 7: Ориентиране на Жълтите Върхове (Финално Решение)',
      nameEn: 'Step 7: Orient Yellow Corners (Final Solve)',
      goalBg: 'Завъртане на жълтите върхове с жълто нагоре за 100% наредено кубче на Рубик!',
      goalEn: 'Twist yellow corners so yellow faces up, completely solving the Rubik\'s Cube!',
      moves: this.compressMoves(moves),
      algoString: this.compressMoves(moves).join(' '),
      stateAfter: state,
      explanationBg: 'Завърта всеки обърнат жълт ъгъл на място чрез повторения на R\' D\' R D (2× или 4×) и превключва само горния слой с U\', докато долните слоеве автоматично се възстановят напълно.',
      explanationEn: 'Twists each remaining corner in place using 2× or 4× R\' D\' R D while rotating only U\' between corners until the lower layers auto-restore and the cube is solved.',
    };
  }

  /**
   * Compress and simplify adjacent moves on the same face.
   * e.g. U U -> U2, R R' -> (empty), F F2 -> F', etc.
   */
  static compressMoves(moves: StandardMove[]): StandardMove[] {
    if (moves.length === 0) return [];
    const result: StandardMove[] = [];

    const getQuarterTurns = (m: StandardMove): { face: string; turns: number } => {
      const face = m[0];
      if (m.endsWith('2')) return { face, turns: 2 };
      if (m.endsWith("'")) return { face, turns: 3 };
      return { face, turns: 1 };
    };

    const makeMove = (face: string, turns: number): StandardMove | null => {
      const mod = turns % 4;
      if (mod === 0) return null;
      if (mod === 1) return face as StandardMove;
      if (mod === 2) return `${face}2` as StandardMove;
      return `${face}'` as StandardMove;
    };

    for (const m of moves) {
      if (result.length === 0) {
        result.push(m);
        continue;
      }

      const prev = result[result.length - 1];
      const pInfo = getQuarterTurns(prev);
      const cInfo = getQuarterTurns(m);

      if (pInfo.face === cInfo.face) {
        result.pop();
        const combined = makeMove(pInfo.face, pInfo.turns + cInfo.turns);
        if (combined) {
          result.push(combined);
        }
      } else {
        result.push(m);
      }
    }

    return result;
  }
}
