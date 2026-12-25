#!/usr/bin/env python3
"""Verifica la matematica degli esempi del catalogo errori (src/errori/catalog.ts).

Per ogni voce c'è un controllo che ricalcola con sympy (o con la sola aritmetica esatta)
tutto quello che l'esempio e la spiegazione affermano: sia il risultato giusto sia quello
sbagliato. Lo script fallisce anche se una voce del catalogo non ha il suo controllo.

Uso (non fa parte di `npm test`: richiede Python e sympy):
    pip install sympy
    python3 scripts/verifica-esempi-errori.py

Quando aggiungi o modifichi una voce del catalogo, aggiungi o aggiorna qui il controllo.
"""

import itertools
import re
import statistics
import sys
from math import comb, factorial, perm
from fractions import Fraction
from pathlib import Path

from sympy import (
    E, I, Abs, asin, Integer, Interval, Matrix, Point, Rational, S, Sum, Union, atan, arg, cos,
    diff, div, eye, expand, expand_log, expand_trig, factor, factorint, ff, igcd, ilcm,
    integrate, limit, log, oo, pi, primerange, series, simplify, sin, solve, solveset,
    sqrt, symbols, tan, exp, Eq, zoo,
)
from sympy.geometry import Line
from sympy.solvers.inequalities import solve_univariate_inequality

x, y, t = symbols("x y t", real=True)
a, b, c, d = symbols("a b c d", positive=True)
r, h = symbols("r h", positive=True)
n = symbols("n", positive=True, integer=True)

CHECKS = {}


def check(code):
    """Registra la funzione come controllo della voce `code`."""

    def register(fn):
        assert code not in CHECKS, f"controllo doppio per {code}"
        CHECKS[code] = fn
        return fn

    return register


def eq(left, right):
    return simplify(left - right) == 0


def ne(left, right):
    return simplify(left - right) != 0


def ineq(expr):
    """Insieme delle soluzioni reali di una disequazione in x."""
    return solve_univariate_inequality(expr, x, relational=False)


def ruffini(coefficients, root):
    """Regola di Ruffini: (coefficienti del quoziente, resto) dividendo per x - root."""
    row = [coefficients[0]]
    for coefficient in coefficients[1:]:
        row.append(coefficient + root * row[-1])
    return row[:-1], row[-1]


# ───────────────────────────── CALC ─────────────────────────────


@check("CALC.MENO_PARENTESI")
def _():
    assert eq(5 * x - (2 * x - 3), 3 * x + 3)
    assert ne(5 * x - (2 * x - 3), 3 * x - 3)
    assert eq(-(a - b), -a + b) and ne(-(a - b), -a - b)


@check("CALC.PRECEDENZA")
def _():
    assert 4**2 == 16 and 3 * 16 == 48 and 2 + 48 == 50 and 2 + 3 * 4**2 == 50
    assert (2 + 3) * 4**2 == 80 != 50


@check("CALC.MENO_POTENZA")
def _():
    assert -(3**2) == -9 and (-3) ** 2 == 9
    assert eq(-(a**2), -a * a) and ne(-(a**2), (-a) ** 2)


@check("CALC.ESPONENTE_NEGATIVO")
def _():
    assert Integer(2) ** -3 == Rational(1, 8) != -8
    assert eq(a**-n, 1 / a**n)


@check("CALC.SOMMA_FRAZIONI")
def _():
    assert Rational(1, 2) + Rational(1, 3) == Rational(5, 6)
    wrong = Rational(1 + 1, 2 + 3)
    assert wrong == Rational(2, 5) and wrong < Rational(1, 2) and wrong != Rational(5, 6)
    assert eq(a / b + c / d, (a * d + b * c) / (b * d))


@check("CALC.PROPRIETA_POTENZE")
def _():
    assert (2**3) ** 2 == 2 ** (3 * 2) == 64
    assert 2 ** (3 + 2) == 32 != 64 and 2**3 * 2**2 == 2**5 == 32
    for m, k in itertools.product(range(1, 5), repeat=2):
        assert 3**m * 3**k == 3 ** (m + k) and (3**m) ** k == 3 ** (m * k)


@check("CALC.PERCENTUALI_SUCCESSIVE")
def _():
    factor_up, factor_down = Rational(12, 10), Rational(8, 10)
    assert factor_up * factor_down == Rational("0.96") == Rational(24, 25)
    assert 100 * factor_up * factor_down == 96 != 100
    assert 1 - factor_up * factor_down == Rational(4, 100)


@check("CALC.PERIODICO")
def _():
    value = Rational(16 - 1, 90)
    assert value == Rational(1, 6)
    # 0,1(6): una cifra prima del periodo, periodo "6" → 0,1 + 0,0666… = 1/10 + (6/9)/10
    assert Rational(1, 10) + Rational(6, 9) / 10 == value
    assert (value * 10**6).floor() == 166666  # le cifre sono davvero 0,166666…
    assert Rational(16, 90) == Rational(8, 45) != value
    assert Rational(16 - 1, 99) == Rational(5, 33) != value


@check("CALC.RAZIONALIZZAZIONE")
def _():
    assert eq(1 / (sqrt(3) + 1), (sqrt(3) - 1) / 2)
    assert expand((sqrt(3) - 1) * (sqrt(3) + 1)) == 2  # 3 - 1
    assert eq(expand((sqrt(3) + 1) ** 2), 4 + 2 * sqrt(3))
    assert eq(1 / (sqrt(3) + 1), (sqrt(3) + 1) / (4 + 2 * sqrt(3)))
    assert eq(1 / (sqrt(a) + sqrt(b)), (sqrt(a) - sqrt(b)) / (a - b))


# ───────────────────────────── ALG ─────────────────────────────


@check("ALG.QUADRATO_BINOMIO")
def _():
    assert expand((x + 3) ** 2) == x**2 + 6 * x + 9
    assert (1 + 3) ** 2 == 16 and 1**2 + 9 == 10
    assert expand((a + b) ** 2) == a**2 + 2 * a * b + b**2
    assert expand((a - b) ** 2) == a**2 - 2 * a * b + b**2


@check("ALG.RADICE_SOMMA")
def _():
    assert sqrt(9 + 16) == 5 and sqrt(9) + sqrt(16) == 7
    assert eq(sqrt(a * b), sqrt(a) * sqrt(b))
    assert ne(sqrt(a + b), sqrt(a) + sqrt(b))


@check("ALG.RADICE_DEL_QUADRATO")
def _():
    t = symbols("t", real=True)
    n = symbols("n", negative=True)
    assert sqrt((-3) ** 2) == 3 and sqrt(9) == 3 and sqrt((-3) ** 2) != -3
    assert eq(sqrt(t**2), Abs(t))
    assert eq(sqrt(n**2), -n)  # per x < 0, √(x²) = −x
    assert ne(sqrt(t**2), t)
    assert expand((t - 3) ** 2) == t**2 - 6 * t + 9 and eq(sqrt((t - 3) ** 2), Abs(t - 3))
    assert sqrt(0**2 - 6 * 0 + 9) == 3 and (0 - 3) == -3
    b = symbols("b", nonnegative=True)
    assert eq(sqrt(t**2 * b), Abs(t) * sqrt(b))
    # Nei limiti per x → −∞: √(x²) = −x, quindi √(x² + x) + x → −1/2.
    assert limit(sqrt(t**2 + t) + t, t, -oo) == Rational(-1, 2)


@check("ALG.SEMPLIFICAZIONE_ADDENDI")
def _():
    assert ((x + 2) / 2).subs(x, 4) == 3 and (x + 1).subs(x, 4) == 5
    assert eq((2 * x + 4) / 2, x + 2)


@check("ALG.SOMMA_QUADRATI")
def _():
    assert expand((x + 3) * (x - 3)) == x**2 - 9
    assert factor(x**2 + 9) == x**2 + 9  # irriducibile
    assert solveset(x**2 + 9, x, S.Reals) == S.EmptySet  # nessuna radice reale
    assert ineq(x**2 + 9 >= 9) == S.Reals
    assert (0**2 + 9, (0 + 3) * (0 - 3)) == (9, -9)


@check("ALG.RUFFINI_SEGNO")
def _():
    p = x**3 + 2 * x**2 - x - 2
    quotient, remainder = div(p, x + 2, x)
    assert quotient == x**2 - 1 and remainder == 0
    assert ruffini([1, 2, -1, -2], -2) == ([1, 0, -1], 0)
    assert ruffini([1, 2, -1, -2], 2) == ([1, 4, 7], 12)
    assert p.subs(x, 2) == 12


@check("ALG.MCD_MCM")
def _():
    assert factorint(12) == {2: 2, 3: 1} and factorint(18) == {2: 1, 3: 2}
    assert igcd(12, 18) == 6 == 2 * 3
    assert ilcm(12, 18) == 36 == 2**2 * 3**2


@check("ALG.DIVISIONE_PER_INCOGNITA")
def _():
    assert set(solve(Eq(x**2, 3 * x), x)) == {0, 3}
    assert solve(Eq(x, 3), x) == [3]  # dividendo per x si perde x = 0
    assert factor(x**2 - 3 * x) == x * (x - 3)


@check("ALG.FORMULA_RISOLUTIVA")
def _():
    p = x**2 - 5 * x + 6
    assert set(solve(p, x)) == {2, 3}
    right = {(5 + s * sqrt(25 - 24)) / 2 for s in (1, -1)}
    assert right == {3, 2}
    wrong = {(-5 + s * sqrt(25 - 24)) / 2 for s in (1, -1)}
    assert wrong == {-2, -3} and all(p.subs(x, v) != 0 for v in wrong)
    # la formula in generale, confrontata con la soluzione simbolica di sympy
    qa, qb, qc = symbols("qa qb qc")
    formula = [(-qb + s * sqrt(qb**2 - 4 * qa * qc)) / (2 * qa) for s in (1, -1)]
    solutions = solve(qa * x**2 + qb * x + qc, x)
    assert len(solutions) == 2 and all(any(eq(sol, f) for f in formula) for sol in solutions)


@check("ALG.LOG_SOMMA")
def _():
    assert log(2, 2) == 1 and log(1, 2) == 0
    assert log(1 + 1, 2) == 1 and log(1, 2) + log(1, 2) == 0
    assert eq(expand_log(log(a * b), force=True), log(a) + log(b))


@check("ALG.LOG_POTENZA")
def _():
    assert 2 * log(3, 3) == 2 and log(3**2, 3) == 2
    assert log(2 * 3, 3) != 2 and 3**2 == 9 and 3**2 != 6
    assert log(8**2, 2) == 6 and log(64, 2) == 6 and log(8, 2) ** 2 == 9


@check("ALG.ESPONENZIALE_SOMMA")
def _():
    assert 2 ** (3 + 2) == 32 == 2**3 * 2**2 == 8 * 4
    assert 2**3 + 2**2 == 12
    assert eq(a ** (x + y), a**x * a**y)


# ───────────────────────────── COND ─────────────────────────────


@check("COND.DENOMINATORE")
def _():
    assert set(solve(x**2 - 4, x)) == {-2, 2}
    assert (x - 2).subs(x, 2) == 0 and (x - 2).subs(x, -2) != 0
    assert solve(Eq((x**2 - 4) / (x - 2), 0), x) == [-2]


@check("COND.RADICE_PARI")
def _():
    assert ineq(x - 3 >= 0) == Interval(3, oo)
    assert 1 - 3 == -2 and sqrt(-2).is_real is False


@check("COND.SOLUZIONI_ESTRANEE")
def _():
    assert expand((x - 2) * (x + 1)) == x**2 - x - 2
    assert set(solve(Eq(x + 2, x**2), x)) == {2, -1}
    assert sqrt(2 + 2) == 2  # x = 2 è soluzione
    assert sqrt(-1 + 2) == 1 != -1  # x = -1 è estranea
    assert solve(Eq(sqrt(x + 2), x), x) == [2]


@check("COND.LOGARITMO")
def _():
    # x > 0 e x - 2 > 0 insieme equivalgono a x > 2
    assert Interval.open(0, oo).intersect(ineq(x - 2 > 0)) == Interval.open(2, oo)
    assert factor(x * (x - 2) - 8) == (x - 4) * (x + 2)
    assert set(solve(x * (x - 2) - 8, x)) == {4, -2}
    assert log(4, 2) + log(4 - 2, 2) == 3  # x = 4 verifica l'equazione
    assert not (-2 > 2)  # x = -2 viola le condizioni


@check("COND.DOMINIO_COMPOSTA")
def _():
    f = lambda value: sqrt(value)
    g = lambda value: 1 / value
    for good in (Rational(1, 2), Integer(3)):
        assert f(g(good)).is_real is True
    for bad in (Integer(-2), Rational(-1, 2)):
        assert f(g(bad)).is_real is False
    assert g(S.Zero) is zoo  # in x = 0 la funzione interna non è definita


@check("COND.AUSILIARIA_IMPOSSIBILE")
def _():
    t, angle = symbols("t"), symbols("angle", real=True)
    assert set(solve(t**2 + t - 2, t)) == {1, -2}
    turn = Interval.Ropen(0, 2 * pi)
    assert solveset(sin(angle) - 1, angle, turn) == {pi / 2}
    assert solveset(sin(angle) + 2, angle, turn) == S.EmptySet
    assert ineq(1 / x >= 0) == Interval.open(0, oo)


# ───────────────────────────── DISEQ ─────────────────────────────


@check("DISEQ.VERSO_NON_INVERTITO")
def _():
    assert ineq(-2 * x < 6) == Interval.open(-3, oo)
    assert (-2 * 0 < 6) and (0 > -3) and not (0 < -3)


@check("DISEQ.SEGNO_DENOMINATORE")
def _():
    assert ineq((x + 1) / (x - 2) > 1) == Interval.open(2, oo)
    assert eq((x + 1) / (x - 2) - 1, 3 / (x - 2))
    assert ineq(3 / (x - 2) > 0) == Interval.open(2, oo)
    assert simplify((x + 1) - (x - 2)) == 3  # x+1 > x-2 è sempre vera: la strada sbagliata
    assert not (Rational(0 + 1, 0 - 2) > 1)  # x = 0 non è soluzione


@check("DISEQ.UNIONE_INTERSEZIONE")
def _():
    assert Interval.open(1, oo).intersect(Interval.open(-oo, 4)) == Interval.open(1, 4)
    assert Union(Interval.open(1, oo), Interval.open(-oo, 4)) == S.Reals


@check("DISEQ.ESTREMI")
def _():
    solution = ineq((x - 1) / (x + 2) >= 0)
    assert solution == Union(Interval.open(-oo, -2), Interval(1, oo))
    assert solution.contains(1) is S.true and solution.contains(-2) is S.false


@check("DISEQ.SECONDO_GRADO")
def _():
    assert set(solve(x**2 - 5 * x + 6, x)) == {2, 3}
    assert ineq(x**2 - 5 * x + 6 > 0) == Union(Interval.open(-oo, 2), Interval.open(3, oo))
    assert ineq(x**2 - 5 * x + 6 < 0) == Interval.open(2, 3)
    p = x**2 - 5 * x + 6
    assert p.subs(x, 0) == 6 and p.subs(x, Rational(5, 2)) == Rational(-1, 4)


@check("DISEQ.VALORE_ASSOLUTO")
def _():
    assert ineq(Abs(x - 1) < 2) == Interval.open(-1, 3)
    assert ineq(Abs(x - 1) > 2) == Union(Interval.open(-oo, -1), Interval.open(3, oo))
    assert ineq(Abs(x) < 3) == Interval.open(-3, 3)
    assert ineq(Abs(x) > 3) == Union(Interval.open(-oo, -3), Interval.open(3, oo))


@check("DISEQ.ZERO_DOPPIO")
def _():
    right = Union(Interval.open(-1, 3), Interval.open(3, oo))
    assert ineq((x - 3) ** 2 * (x + 1) > 0) == right
    wrong = ineq((x - 3) * (x + 1) > 0)  # (x − 3)² studiato come x − 3
    assert wrong == Union(Interval.open(-oo, -1), Interval.open(3, oo))
    assert wrong != right
    assert ((0 - 3) ** 2 * (0 + 1)) == 9 and right.contains(0) is S.true and wrong.contains(0) is S.false


@check("DISEQ.BASE_MINORE_DI_UNO")
def _():
    half = Rational(1, 2)
    assert half**2 == Rational(1, 4)
    right = ineq(half**x > Rational(1, 4))
    assert right == Interval.open(-oo, 2)
    wrong = Interval.open(2, oo)  # verso tenuto passando agli esponenti
    assert half**3 == Rational(1, 8) and not (half**3 > Rational(1, 4))
    assert right.contains(3) is S.false and wrong.contains(3) is S.true


# ───────────────────────────── LOG ─────────────────────────────


@check("LOG.NEGAZIONE_PER_OGNI")
def _():
    primes = list(primerange(2, 500))
    assert not all(p % 2 == 1 for p in primes)  # «tutti i primi sono dispari» è falsa
    assert [p for p in primes if p % 2 == 0] == [2]  # la negazione è vera, per p = 2
    assert not all(p % 2 == 0 for p in primes)  # «tutti i primi sono pari» è falsa


@check("LOG.NEGAZIONE_ESISTE")
def _():
    numbers = range(0, 1001)
    assert any(m % 2 == 0 for m in numbers)  # «esiste un naturale pari» è vera
    assert not all(m % 2 == 1 for m in numbers)  # la negazione «ogni naturale è dispari» è falsa
    assert any(m % 2 == 1 for m in numbers)  # «esiste un naturale dispari» è vera anch'essa


@check("LOG.NEGAZIONE_DISUGUAGLIANZA")
def _():
    for x in [Rational(k, 4) for k in range(-40, 41)]:
        assert (not (x > 3)) == (x <= 3)
    assert not (3 > 3) and 3 <= 3 and not (3 < 3)


@check("LOG.NECESSARIA_SUFFICIENTE")
def _():
    numbers = range(1, 1001)
    assert all(m % 2 == 0 for m in numbers if m % 6 == 0)  # multiplo di 6 → pari
    assert 4 % 2 == 0 and 4 % 6 != 0  # pari non basta per essere multiplo di 6


@check("LOG.INVERSA")
def _():
    numbers = range(1, 1001)
    A_ = lambda m: m % 4 == 0
    B_ = lambda m: m % 2 == 0
    assert all((not A_(m)) or B_(m) for m in numbers)  # se A allora B
    assert not all((not B_(m)) or A_(m) for m in numbers) and B_(6) and not A_(6)  # viceversa
    assert not all(A_(m) or not B_(m) for m in numbers) and (not A_(6)) and B_(6)  # se non A allora non B
    assert all(B_(m) or not A_(m) for m in numbers)  # se non B allora non A


@check("LOG.DE_MORGAN")
def _():
    values = range(-50, 51)
    P = lambda v: v % 2 == 0
    Q = lambda v: v > 10
    assert all((not (P(v) and Q(v))) == ((not P(v)) or (not Q(v))) for v in values)
    assert all((not (P(v) or Q(v))) == ((not P(v)) and (not Q(v))) for v in values)
    # la versione sbagliata «dispari e ≤ 10» non coincide: per x = 4 l'originale è falso
    assert not (P(4) and Q(4)) and not ((not P(4)) and (not Q(4)))
    assert any((not (P(v) and Q(v))) != ((not P(v)) and (not Q(v))) for v in values)
    assert all((not Q(v)) == (v <= 10) for v in values)  # per gli interi, non(x > 10) è x ≤ 10


@check("LOG.APPARTENENZA_INCLUSIONE")
def _():
    A_ = frozenset({1, 2, 3})
    assert 2 in A_ and frozenset({2}) <= A_  # 2 ∈ A e {2} ⊆ A
    assert frozenset({2}) not in A_  # {2} ∈ A è falsa: gli elementi di A sono numeri


@check("LOG.O_ESCLUSIVO")
def _():
    A_, B_ = {1, 2, 3}, {3, 4}
    assert A_ | B_ == {1, 2, 3, 4} and A_ ^ B_ == {1, 2, 4}  # unione giusta, «o esclusivo» sbagliato
    assert 6 % 2 == 0 and 6 % 3 == 0 and (6 % 2 == 0 or 6 % 3 == 0)


@check("LOG.COPPIA_ORDINATA")
def _():
    A_, B_ = [1, 2], [5]
    AB = set(itertools.product(A_, B_))
    BA = set(itertools.product(B_, A_))
    assert AB == {(1, 5), (2, 5)} and BA == {(5, 1), (5, 2)} and AB != BA
    assert (5, 1) not in AB


@check("LOG.PORTATA_NEGAZIONE")
def _():
    A_, B_ = False, False
    assert ((not A_) and B_) is False
    assert (not (A_ and B_)) is True


@check("LOG.UNIONE_INTERSEZIONE")
def _():
    A_, B_ = {1, 2, 3}, {2, 3, 5}
    assert A_ & B_ == {2, 3} and A_ | B_ == {1, 2, 3, 5} and (A_ & B_) <= (A_ | B_)


@check("LOG.DIFFERENZA_INSIEMI")
def _():
    A_, B_ = {1, 2, 3, 4}, {3, 4, 5}
    assert A_ - B_ == {1, 2}
    assert B_ - A_ == {5} and A_ & B_ == {3, 4} and A_ != A_ - B_


@check("LOG.COMPLEMENTARE")
def _():
    U = set(range(1, 7))
    A_, B_ = {1, 2}, {2, 3}
    assert U - (A_ | B_) == {4, 5, 6}
    assert (U - A_) | B_ == {2, 3, 4, 5, 6} != U - (A_ | B_)


@check("LOG.INCLUSIONE_ESCLUSIONE")
def _():
    calcio = set(range(1, 16))  # 15 studenti
    pallavolo = set(range(12, 22))  # 10 studenti, 4 in comune (12-15)
    assert len(calcio) == 15 and len(pallavolo) == 10 and len(calcio & pallavolo) == 4
    assert len(calcio | pallavolo) == 15 + 10 - 4 == 21 != 25
    assert len(calcio - pallavolo) == 15 - 4 == 11


# ───────────────────────────── FUNZ ─────────────────────────────


@check("FUNZ.TRASLAZIONE_ORIZZONTALE")
def _():
    g = (x**2).subs(x, x + 2)  # f(x+2) con f(x) = x²
    assert g == (x + 2) ** 2
    assert solve(diff(g, x), x) == [-2] and g.subs(x, -2) == 0  # vertice in (-2, 0)
    assert -2 < 0  # a sinistra del vertice di x², che sta in 0


@check("FUNZ.INVERSA_RECIPROCO")
def _():
    f = lambda value: 2 * value + 1
    finv = lambda value: (value - 1) / 2
    assert solve(Eq(y, f(x)), x) == [finv(y)]
    assert eq(finv(f(x)), x) and eq(f(finv(x)), x)
    assert ne(finv(x), 1 / f(x))


@check("FUNZ.ORDINE_COMPOSIZIONE")
def _():
    f = lambda value: value + 1
    g = lambda value: value**2
    assert expand(f(g(x))) == x**2 + 1
    assert expand(g(f(x))) == x**2 + 2 * x + 1
    assert ne(f(g(x)), g(f(x)))



@check("FUNZ.DOMINIO_CODOMINIO")
def _():
    f = lambda value: value**2
    # Da [0; +∞) a [0; +∞): l'unica controimmagine di y ≥ 0 nel dominio è √y.
    for k in range(0, 10):
        assert [s for s in solve(Eq(f(x), k), x) if s >= 0] == [sqrt(k)]
    # Da ℝ a ℝ: f(−2) = f(2), e −1 non è raggiunto.
    assert f(-2) == f(2) == 4
    assert solveset(Eq(f(x), -1), x, S.Reals) == S.EmptySet


@check("FUNZ.DILATAZIONE_ORIZZONTALE")
def _():
    f = lambda value: value**2 - 1
    assert expand(f(2 * x)) == 4 * x**2 - 1
    assert set(solve(f(2 * x), x)) == {Rational(-1, 2), Rational(1, 2)}
    assert set(solve(f(x), x)) == {-1, 1} and f(2 * 2) != 0


@check("FUNZ.FATTORE_NON_RACCOLTO")
def _():
    g = lambda value: sqrt(2 * value - 4)
    assert expand(2 * (x - 2)) == 2 * x - 4
    assert g(2) == 0 and g(4) == 2 and g(4) != 0


@check("FUNZ.ORDINATA_SOLUZIONE")
def _():
    assert set(solve(Eq(x**2, x + 2), x)) == {-1, 2}
    assert [(v, v**2) for v in (-1, 2)] == [(-1, 1), (2, 4)] and all(v**2 == v + 2 for v in (-1, 2))
    assert 1**2 == 1 != 1 + 2 and 4**2 != 4 + 2

# ───────────────────────────── TRIG ─────────────────────────────


@check("TRIG.GRADI_RADIANTI")
def _():
    assert 180 * pi / 180 == pi
    assert 45 * pi / 180 == pi / 4 and 45 * pi != pi / 4
    assert (pi / 6) * 180 / pi == 30


@check("TRIG.PERIODICITA")
def _():
    assert set(solveset(Eq(cos(x), Rational(1, 2)), x, Interval.Ropen(0, 2 * pi))) == {pi / 3, 5 * pi / 3}
    assert -pi / 3 + 2 * pi == 5 * pi / 3  # ±π/3 + 2kπ copre entrambe
    assert simplify(sin(x + 2 * pi) - sin(x)) == 0 and simplify(cos(x + 2 * pi) - cos(x)) == 0  # un giro in più
    for k in range(-3, 4):
        assert simplify(cos(pi / 3 + 2 * k * pi) - Rational(1, 2)) == 0
        assert simplify(cos(-pi / 3 + 2 * k * pi) - Rational(1, 2)) == 0
        assert simplify(tan(pi / 4 + k * pi) - 1) == 0


@check("TRIG.SOLUZIONI_PERSE")
def _():
    window = Interval.Ropen(0, 2 * pi)
    assert set(solveset(Eq(sin(x), Rational(1, 2)), x, window)) == {pi / 6, 5 * pi / 6}
    assert pi - pi / 6 == 5 * pi / 6
    assert set(solveset(Eq(cos(x), Rational(1, 2)), x, window)) == {pi / 3, 5 * pi / 3}
    assert 2 * pi - pi / 3 == 5 * pi / 3
    for value in (Rational(-9, 10), Rational(-1, 2), Integer(0), Rational(3, 4)):
        assert len(solveset(Eq(sin(x), value), x, window)) == 2  # |a| < 1: due soluzioni
        assert len(solveset(Eq(cos(x), value), x, window)) == 2
    assert simplify(sin(pi - x) - sin(x)) == 0 and simplify(cos(-x) - cos(x)) == 0
    assert ne(cos(pi - pi / 3), cos(pi / 3))  # π − x₁ non va bene per il coseno


@check("TRIG.SOMMA_ARGOMENTI")
def _():
    assert expand_trig(sin(a + b)) == sin(a) * cos(b) + cos(a) * sin(b)
    assert expand_trig(cos(a + b)) == cos(a) * cos(b) - sin(a) * sin(b)
    assert sin(pi / 6 + pi / 3) == sin(pi / 2) == 1
    assert eq(sin(pi / 6) + sin(pi / 3), (1 + sqrt(3)) / 2) and ne((1 + sqrt(3)) / 2, 1)
    assert abs(float(tan(pi / 3) - tan(pi / 4)) - float(tan(pi / 12))) > 0.4


@check("TRIG.SENO_COSENO")
def _():
    assert sin(pi / 6) == Rational(1, 2) and cos(pi / 6) == sqrt(3) / 2
    assert ne(sin(pi / 6), sqrt(3) / 2)
    assert 10 * sin(pi / 6) == 5 and eq(10 * cos(pi / 6), 5 * sqrt(3)) and ne(5, 5 * sqrt(3))


@check("TRIG.SEGNO_QUADRANTE")
def _():
    assert cos(2 * pi / 3) == -cos(pi / 3) == Rational(-1, 2)
    assert ne(cos(2 * pi / 3), Rational(1, 2))


@check("TRIG.INVERSA_INTERVALLO")
def _():
    assert asin(Rational(-1, 2)) == -pi / 6
    assert sin(7 * pi / 6) == Rational(-1, 2) and not (-pi / 2 <= 7 * pi / 6 <= pi / 2)
    assert asin(sin(5 * pi / 6)) == pi / 6


# ───────────────────────────── GEO ─────────────────────────────


@check("GEO.SIMILITUDINE")
def _():
    k = Rational(4, 2)
    assert k == 2
    assert 4**2 == 16 and 2**2 == 4 and Rational(16, 4) == k**2 == 4
    assert 4**3 == 64 and 2**3 == 8 and Rational(64, 8) == k**3 == 8


@check("GEO.FORMULA_SOLIDO")
def _():
    cone = integrate(pi * (r * t / h) ** 2, (t, 0, h))  # sezioni circolari di raggio r·t/h
    assert eq(cone, pi * r**2 * h / 3)
    cylinder = pi * r**2 * h
    assert eq(cone / cylinder, Rational(1, 3))
    assert cone.subs({r: 3, h: 4}) == 12 * pi and cylinder.subs({r: 3, h: 4}) == 36 * pi
    assert Rational(36, 12) == 3
    # Triangolo con base 6 e altezza 4: metà del rettangolo.
    assert Rational(6 * 4, 2) == 12 != 24
    assert eq(diff(pi * r**2, r), 2 * pi * r)


@check("GEO.COMPLEMENTARE_SUPPLEMENTARE")
def _():
    assert 90 - 35 == 55 and 180 - 35 == 145


@check("GEO.ANGOLI_PARALLELE")
def _():
    assert 180 - 70 == 110


@check("GEO.CRITERIO_CONGRUENZA")
def _():
    # AC² = AB² + BC² − 2·AB·BC·cos B, con AB = 6, AC = 4, B = 30°: due soluzioni positive per BC
    sols = solve(Eq(4**2, 6**2 + x**2 - 2 * 6 * x * cos(pi / 6)), x)
    assert len(sols) == 2 and all(s > 0 for s in sols)
    assert {simplify(s - (3 * sqrt(3) + sqrt(7))) == 0 or simplify(s - (3 * sqrt(3) - sqrt(7))) == 0 for s in sols} == {True}
    assert ne(sols[0], sols[1])


@check("GEO.PITAGORA_IPOTENUSA")
def _():
    assert sqrt(13**2 - 5**2) == 12
    assert sqrt(13**2 + 5**2) == sqrt(194) and 13.9 < float(sqrt(194)) < 13.95 and sqrt(194) > 13


@check("GEO.EUCLIDE_SCAMBIO")
def _():
    assert sqrt(25 * 9) == 15 and sqrt(25 * 16) == 20 and sqrt(9 * 16) == 12
    assert 15**2 + 20**2 == 25**2


@check("GEO.ANGOLO_CIRCONFERENZA")
def _():
    assert Rational(100, 2) == 50 and 100 * 2 == 200


@check("GEO.LATO_ALTEZZA")
def _():
    hh = 5 * sin(pi / 6)
    assert hh == Rational(5, 2) and 10 * hh == 25 and 10 * 5 == 50


@check("GEO.SETTORE_ARCO")
def _():
    assert Rational(60, 360) * pi * 6**2 == 6 * pi
    assert Rational(60, 360) * 2 * pi * 6 == 2 * pi


@check("GEO.COSTRUZIONE_ORDINE")
def _():
    # A(0; 0), B(4; 0), raggio 3 > 2: gli archi si incontrano in P(2; √5) e Q(2; −√5), sulla retta x = 2
    P = Point(2, sqrt(5)); Q = Point(2, -sqrt(5)); A = Point(0, 0); B = Point(4, 0)
    assert A.distance(P) == 3 and B.distance(P) == 3 and A.distance(Q) == 3 and B.distance(Q) == 3
    assert Line(P, Q).is_perpendicular(Line(A, B)) and Line(P, Q).contains(A.midpoint(B))


@check("GEO.RETTE_SGHEMBE")
def _():
    from sympy import Point3D
    from sympy.geometry import Line3D
    A, B, C, G = Point3D(0, 0, 0), Point3D(1, 0, 0), Point3D(1, 1, 0), Point3D(1, 1, 1)
    ab, cg = Line3D(A, B), Line3D(C, G)
    assert not ab.is_parallel(cg) and ab.intersection(cg) == []


@check("GEO.DISTANZA_PUNTO_RETTA")
def _():
    assert Abs(3 * 1 + 4 * 2 - 5) / sqrt(3**2 + 4**2) == Rational(6, 5)
    # la stessa retta scritta come y = -3/4 x + 5/4
    assert eq(3 * x + 4 * (-Rational(3, 4) * x + Rational(5, 4)) - 5, 0)
    # verifica indipendente: distanza minima dai punti della retta
    s = symbols("s", real=True)
    squared = (s - 1) ** 2 + ((5 - 3 * s) / 4 - 2) ** 2
    best = solve(diff(squared, s), s)
    assert len(best) == 1 and sqrt(squared.subs(s, best[0])) == Rational(6, 5)
    # e con la geometria di sympy
    line = Line(Point(0, Rational(5, 4)), Point(Rational(5, 3), 0))
    assert line.distance(Point(1, 2)) == Rational(6, 5)


@check("GEO.COEFFICIENTE_ANGOLARE")
def _():
    A, B = Point(1, 2), Point(3, 8)
    assert Line(A, B).slope == 3 == Rational(8 - 2, 3 - 1)
    assert Rational(3 - 1, 8 - 2) == Rational(1, 3) and Rational(8 - 2, 1 - 3) == -3
    assert Line(A, B).slope != Rational(1, 3) and Line(A, B).slope != -3


@check("GEO.PERPENDICOLARE_RECIPROCO")
def _():
    r_ = Line(Point(0, 1), Point(1, 3))  # y = 2x + 1
    assert r_.slope == 2
    assert r_.is_perpendicular(Line(Point(0, 0), Point(2, -1)))  # m' = -1/2
    assert 2 * (-2) == -4 and 2 * Rational(1, 2) == 1
    assert not r_.is_perpendicular(Line(Point(0, 0), Point(1, -2)))
    assert not r_.is_perpendicular(Line(Point(0, 0), Point(2, 1)))


@check("GEO.CENTRO_RAGGIO")
def _():
    from sympy import Circle

    expr = x**2 + y**2 - 6 * x + 4 * y - 3
    assert eq(expr, (x - 3) ** 2 + (y + 2) ** 2 - 16)
    circle = Circle(Point(3, -2), 4)
    assert eq(circle.equation(x, y), expr)
    assert sqrt(9 + 4 + 3) == 4 and sqrt(36 + 16 + 3) == sqrt(55)


@check("GEO.FUOCO_PARABOLA")
def _():
    F, k = Point(0, Rational(1, 8)), -Rational(1, 8)
    P = Point(1, 2)
    assert P.y == 2 * P.x**2
    assert F.distance(P) == Rational(17, 8) == P.y - k
    # ogni punto della parabola è equidistante da fuoco e direttrice
    assert eq((x**2 + (2 * x**2 - Rational(1, 8)) ** 2) - (2 * x**2 + Rational(1, 8)) ** 2, 0)
    wrong = Point(0, Rational(1, 2))
    assert wrong.distance(P) != P.y + Rational(1, 2)


@check("GEO.FUOCHI_CONICA")
def _():
    from sympy import Ellipse

    el = Ellipse(Point(0, 0), 5, 3)
    assert set(el.foci) == {Point(4, 0), Point(-4, 0)} and sqrt(25 - 9) == 4
    # iperbole: |PF1 - PF2| = 2a sul punto (4·sec θ; 3·tan θ) con θ generico: provato in (5; 9/4)
    P = Point(5, Rational(9, 4))
    assert eq(P.x**2 / 16 - P.y**2 / 9, 1)
    assert Abs(P.distance(Point(5, 0)) - P.distance(Point(-5, 0))) == 8 and sqrt(16 + 9) == 5
    assert sqrt(25 + 9) == sqrt(34) and 5 - 3 == 2


@check("GEO.ASINTOTI_IPERBOLE")
def _():
    yy = 3 * sqrt(x**2 / 16 - 1)
    assert limit(yy / x, x, oo) == Rational(3, 4)
    assert limit(yy - Rational(3, 4) * x, x, oo) == 0
    assert Rational(3, 4) != Rational(4, 3)


# ───────────────────────────── STAT ─────────────────────────────


@check("STAT.EVENTI_NON_DISGIUNTI")
def _():
    A_, B_ = {2, 4, 6}, {4, 5, 6}
    P = lambda event: Rational(len(event), 6)
    assert P(A_) == P(B_) == Rational(3, 6) and P(A_ & B_) == Rational(2, 6)
    assert P(A_ | B_) == Rational(4, 6) == Rational(2, 3)
    assert P(A_) + P(B_) - P(A_ & B_) == P(A_ | B_)
    assert P(A_) + P(B_) == 1 != P(A_ | B_)  # sommando senza togliere l'intersezione si avrebbe 1


@check("STAT.ORDINE_CONTA")
def _():
    assert comb(10, 2) == 45 == len(list(itertools.combinations(range(10), 2)))
    assert perm(10, 2) == 90 == len(list(itertools.permutations(range(10), 2)))
    assert ff(10, 2) == 90 == Integer(3628800) / Integer(40320)  # 10!/(10-2)!
    assert comb(10, 2) == perm(10, 2) // 2  # D = C · k!, con k = 2


@check("STAT.SCELTE_SOMMATE")
def _():
    primi, secondi = range(3), range(4)
    assert len(list(itertools.product(primi, secondi))) == 12 == 3 * 4
    assert 3 + 4 == 7 != 12  # i 7 modi sono quelli di un piatto solo


@check("STAT.RIPETIZIONE")
def _():
    cifre = range(10)
    assert len(list(itertools.permutations(cifre, 3))) == 720 == 10 * 9 * 8 == perm(10, 3)
    assert len(list(itertools.product(cifre, repeat=3))) == 1000 == 10**3


@check("STAT.ELEMENTI_UGUALI")
def _():
    assert len(set(itertools.permutations("ANNA"))) == 6 == factorial(4) // (factorial(2) * factorial(2))
    assert factorial(4) == 24


@check("STAT.CASI_NON_EQUIPROBABILI")
def _():
    coppie = list(itertools.product(range(1, 7), repeat=2))
    sette = [c for c in coppie if sum(c) == 7]
    assert len(coppie) == 36 and len(sette) == 6 and Rational(len(sette), 36) == Rational(1, 6)
    somme = {sum(c) for c in coppie}
    assert somme == set(range(2, 13)) and len(somme) == 11
    assert Rational(1, 11) != Rational(1, 6)
    assert sum(1 for c in coppie if sum(c) == 2) < len(sette)  # la somma 7 è più probabile della 2


@check("STAT.CONTRARIO")
def _():
    coppie = list(itertools.product(range(1, 7), repeat=2))
    nessun6 = [c for c in coppie if 6 not in c]
    almeno6 = [c for c in coppie if 6 in c]
    assert Rational(len(nessun6), 36) == Rational(25, 36)
    assert Rational(len(almeno6), 36) == 1 - Rational(25, 36) == Rational(11, 36)
    assert 1 - Rational(1, 36) == Rational(35, 36) != Rational(11, 36)


@check("STAT.INDIPENDENZA")
def _():
    mazzo = ["asso"] * 4 + ["altro"] * 36
    coppie = list(itertools.permutations(range(40), 2))
    due_assi = [c for c in coppie if mazzo[c[0]] == "asso" and mazzo[c[1]] == "asso"]
    assert Rational(len(due_assi), len(coppie)) == Rational(4, 40) * Rational(3, 39) == Rational(1, 130)
    assert Rational(4, 40) * Rational(4, 40) == Rational(1, 100) != Rational(1, 130)


@check("STAT.CONDIZIONATA_SCAMBIATA")
def _():
    A_, B_ = {6}, {2, 4, 6}
    assert Rational(len(A_ & B_), len(B_)) == Rational(1, 3)  # P(A|B)
    assert Rational(len(A_ & B_), len(A_)) == 1  # P(B|A)


@check("STAT.BERNOULLI_COEFFICIENTE")
def _():
    lanci = list(itertools.product("TC", repeat=3))
    due_teste = [s for s in lanci if s.count("T") == 2]
    assert Rational(len(due_teste), 8) == comb(3, 2) * Rational(1, 2) ** 2 * Rational(1, 2) == Rational(3, 8)
    assert Rational(1, 2) ** 3 == Rational(1, 8) and Rational(sum(1 for s in lanci if s == tuple("TTC")), 8) == Rational(1, 8)


@check("STAT.PERCORSO_SOLO")
def _():
    percorsi = [Rational(3, 5) * Rational(1, 50), Rational(2, 5) * Rational(1, 20)]
    assert percorsi == [Rational(3, 250), Rational(5, 250)]
    assert sum(percorsi) == Rational(8, 250) == Rational(4, 125) != percorsi[0]
    assert percorsi[0] / sum(percorsi) == Rational(3, 8) != percorsi[0]


@check("STAT.MEDIANA")
def _():
    data = [7, 1, 9, 3, 5]
    assert data[len(data) // 2] == 9  # valore centrale senza ordinare
    assert sorted(data) == [1, 3, 5, 7, 9] and statistics.median(data) == 5


@check("STAT.MEDIA_PONDERATA")
def _():
    assert Rational(4 + 8, 2) == 6
    assert Rational(4 * 1 + 8 * 3, 1 + 3) == 7
    assert Rational(sum([4, 8, 8, 8]), 4) == 7  # la stessa media sui dati ripetuti


@check("STAT.FREQUENZA_RELATIVA")
def _():
    assert Rational(5, 25) == Rational(1, 5) and Rational(5, 25) * 100 == 20
    assert Rational(5, 4) != Rational(5, 25)


@check("STAT.FREQUENZA_CUMULATA")
def _():
    freq = [3, 6, 7, 4]  # voti 5, 6, 7, 8
    assert sum(freq[:3]) == 16
    assert sum(freq[:2]) == 9 and freq[2] == 7 and sum(freq[2:]) == 11


@check("STAT.SETTORE_TORTA")
def _():
    assert Rational(30, 100) * 360 == 108


@check("STAT.ISTOGRAMMA_DENSITA")
def _():
    assert Rational(20, 10) == 2 and Rational(30, 40 - 10) == 1
    assert Rational(20, 10) > Rational(30, 30)


@check("STAT.MODA_FREQUENZA")
def _():
    freq = {38: 4, 39: 9, 40: 6, 41: 2}
    assert max(freq, key=freq.get) == 39 and max(freq.values()) == 9


@check("STAT.DEVIAZIONE_VARIANZA")
def _():
    data = [2, 4, 4, 4, 5, 5, 7, 9]
    assert statistics.mean(data) == 5 and statistics.pvariance(data) == 4
    assert sqrt(4) == 2 and 4**2 == 16


@check("STAT.VARIANZA_FORMULA")
def _():
    data = [1, 2, 3]
    mq = Rational(sum(x * x for x in data), 3)
    qm = Rational(sum(data), 3) ** 2
    assert mq == Rational(14, 3) and qm == 4
    assert mq - qm == Rational(2, 3) == statistics.pvariance([Fraction(x) for x in data])
    assert qm - mq == Rational(-2, 3)


@check("STAT.TRASFORMAZIONE_LINEARE")
def _():
    a, b, media, varianza = 3, 5, 10, 4
    assert a * media + b == 35 and a**2 * varianza == 36 and sqrt(a**2 * varianza) == 6
    assert a * varianza == 12 and a * varianza + b == 17
    dati = [8, 8, 12, 12]  # media 10, varianza 4
    assert statistics.mean(dati) == 10 and statistics.pvariance(dati) == 4
    assert statistics.pvariance([a * x + b for x in dati]) == 36


@check("STAT.MEDIANA_PARI")
def _():
    dati = [3, 4, 5, 8, 10, 12]
    assert dati == sorted(dati) and dati[2] == 5 and dati[3] == 8
    assert statistics.median(dati) == Fraction(13, 2)


@check("STAT.INDICE_SCAMBIATO")
def _():
    dati = [1, 1, 2, 4, 7]
    assert statistics.mean(dati) == 3 and statistics.median(dati) == 2 and statistics.mode(dati) == 1


@check("STAT.MEDIA_AGGIORNATA")
def _():
    n, media, nuovo = 4, 10, 25
    assert n * media + nuovo == 65 and Fraction(65, n + 1) == 13
    assert Fraction(65, n) == Fraction(1625, 100) and Fraction(media + nuovo, n + 1) == 7
    assert statistics.mean([10, 10, 10, 10, 25]) == 13


# ───────────────────────────── AN ─────────────────────────────


@check("AN.COMPLESSI_ARGOMENTO")
def _():
    z = -1 + I
    assert arg(z) == 3 * pi / 4 and Abs(z) == sqrt(2)
    assert atan(Rational(1, -1)) == -pi / 4 and -pi / 4 + pi == 3 * pi / 4
    assert simplify(sqrt(2) * (cos(3 * pi / 4) + I * sin(3 * pi / 4)) - z) == 0


@check("AN.FORMA_INDETERMINATA")
def _():
    assert limit((1 + 1 / n) ** n, n, oo) == E  # forma 1^∞, non vale 1
    assert limit(x**2 - x, x, oo) == oo  # forma ∞ - ∞, non vale 0
    assert limit(x**2, x, oo) == oo and limit(x, x, oo) == oo


@check("AN.HOPITAL_IPOTESI")
def _():
    assert limit((x + 1) / (x + 2), x, 0) == Rational(1, 2)
    assert (x + 1).subs(x, 0) != 0  # non è una forma 0/0
    assert diff(x + 1, x) / diff(x + 2, x) == 1 != Rational(1, 2)


@check("AN.DERIVATA_COMPOSTA")
def _():
    assert eq(diff(sin(x**2), x), 2 * x * cos(x**2))
    assert ne(diff(sin(x**2), x), cos(x**2))


@check("AN.DERIVATA_PRODOTTO")
def _():
    assert eq(diff(x * exp(x), x), (x + 1) * exp(x))
    assert ne(diff(x * exp(x), x), exp(x))


@check("AN.PUNTO_CRITICO")
def _():
    f = x**3
    assert diff(f, x).subs(x, 0) == 0 and diff(f, x) == 3 * x**2
    assert ineq(3 * x**2 >= 0) == S.Reals
    # x³ è strettamente crescente su tutto R, quindi 0 non è né massimo né minimo.
    # (is_strictly_increasing di sympy dà "non so" perché la derivata si annulla in 0.)
    # Dimostrazione: q³ - p³ = (q - p)(p² + pq + q²) e p² + pq + q² = (p + q/2)² + 3q²/4,
    # che è positivo se p e q non sono entrambi nulli, cioè sempre quando p < q.
    p, q = symbols("p q", real=True)
    assert expand((q - p) * (p**2 + p * q + q**2)) == q**3 - p**3
    assert expand((p + q / 2) ** 2 + 3 * q**2 / 4 - (p**2 + p * q + q**2)) == 0
    assert all(i**3 < j**3 for i in range(-6, 7) for j in range(-6, 7) if i < j)


@check("AN.TAYLOR_ORDINE")
def _():
    assert limit((sin(x) - x) / x**3, x, 0) == Rational(-1, 6)
    assert series(sin(x), x, 0, 4).removeO() == x - x**3 / 6
    assert series(sin(x) - x, x, 0, 6).removeO() == -(x**3) / 6 + x**5 / 120  # primo termine: x³


@check("AN.COSTANTE_INTEGRAZIONE")
def _():
    assert diff(x**2, x) == 2 * x and diff(x**2 + 5, x) == 2 * x
    assert integrate(2 * x, x) == x**2  # sympy omette il + c, che nel testo va scritto


@check("AN.TERMINE_GENERALE")
def _():
    k = symbols("k", positive=True, integer=True)
    assert limit(1 / n, n, oo) == 0
    assert Sum(1 / k, (k, 1, oo)).is_convergent() is S.false
    assert Sum(1 / k, (k, 1, oo)).doit() == oo


# ───────────────────────────── ALIN ─────────────────────────────

A = Matrix([[1, 1], [0, 1]])
B = Matrix([[1, 0], [1, 1]])


@check("ALIN.PRODOTTO_COMMUTATIVO")
def _():
    assert A * B == Matrix([[2, 1], [1, 1]])
    assert B * A == Matrix([[1, 1], [1, 2]])
    assert A * B != B * A


@check("ALIN.RANGO_DIMENSIONE")
def _():
    M = Matrix([[1, 2, 3], [2, 4, 6]])
    assert M.shape == (2, 3) and M.rank() == 1
    assert len(M.columnspace()) == 1
    assert M.row(1) == 2 * M.row(0)


@check("ALIN.DET_SOMMA")
def _():
    assert (eye(2) + eye(2)).det() == 4 and eye(2).det() + eye(2).det() == 2
    for P_, Q_ in [(A, B), (Matrix([[2, 1], [0, 3]]), Matrix([[1, 4], [2, 5]]))]:
        assert (P_ * Q_).det() == P_.det() * Q_.det()  # moltiplicativo
    assert (A + B).det() != A.det() + B.det()


@check("ALIN.DET_MULTIPLO")
def _():
    k = symbols("k")
    generic = Matrix(3, 3, symbols("m0:9"))
    assert expand((k * generic).det() - k**3 * generic.det()) == 0
    M = Matrix([[2, 0, 0], [0, 1, 0], [0, 0, 1]])
    assert M.det() == 2 and (2 * M).det() == 16 == 2**3 * 2 != 2 * 2


@check("ALIN.INVERSA_PRODOTTO")
def _():
    assert (A * B).inv() == Matrix([[1, -1], [-1, 2]])
    assert B.inv() * A.inv() == (A * B).inv()
    assert A.inv() * B.inv() == Matrix([[2, -1], [-1, 1]]) != (A * B).inv()


@check("ALIN.AUTOVETTORE_NULLO")
def _():
    M = Matrix([[2, 0], [0, 3]])
    zero = Matrix([0, 0])
    assert M * zero == 2 * zero == 3 * zero  # il vettore nullo «va bene» per ogni λ
    assert M.eigenvals() == {2: 1, 3: 1}
    vectors = {value: vs for value, _mult, vs in M.eigenvects()}
    assert vectors[2] == [Matrix([1, 0])] and vectors[3] == [Matrix([0, 1])]
    assert 0 in Matrix([[0, 0], [0, 1]]).eigenvals()  # λ = 0 può essere un autovalore


# ───────────────────────────── FORMA ─────────────────────────────


@check("FORMA.DECIMALE")
def _():
    assert sqrt(2) ** 2 == 2
    assert Rational("1.414") ** 2 == Rational("1.999396") != 2


@check("FORMA.NON_RICHIESTA")
def _():
    assert expand((x - 1) * (x + 1)) == x**2 - 1
    assert factor(x**2 - 1) == (x - 1) * (x + 1)
    assert (x**2 - 1) != (x - 1) * (x + 1)  # stessa funzione, forma diversa


# ───────────────────────────── esecuzione ─────────────────────────────


# ───────────── voci aggiunte nella sessione 3 (generatori di riferimento) ─────────────


@check("CALC.SEGNO_TRASPORTO")
def _():
    assert solve(Eq(x + 5, 2), x) == [-3]
    assert -3 + 5 == 2 and 7 + 5 == 12 and 2 + 5 == 7


@check("CALC.CRITERIO_DIVISIBILITA")
def _():
    assert 13 % 10 == 3 and 13 % 3 != 0 and (1 + 3) == 4
    assert 27 % 3 == 0
    assert 314 % 10 == 4 and 14 % 4 != 0 and 314 % 4 == 2 and 4 * 78 + 2 == 314


@check("CALC.DECIMALE_FRAZIONE")
def _():
    assert Rational("0.05") == Rational(5, 100) == Rational(1, 20)
    assert Rational(5, 10) == Rational(1, 2) != Rational("0.05")
    assert Rational("0.375") == Rational(375, 1000) == Rational(3, 8)


@check("CALC.RAZIONALE_IRRAZIONALE")
def _():
    assert Rational(1, 3) * 10**6 // 1 == 333333  # 0,333…
    assert sqrt(49) == 7
    assert sqrt(8).is_rational is False and pi.is_rational is False
    assert Rational("3.14") != pi and Rational(22, 7) != pi


@check("CALC.CAMBIO_BASE")
def _():
    assert 11 == 2 * 5 + 1 and 5 == 2 * 2 + 1 and 2 == 2 * 1 + 0 and 1 == 2 * 0 + 1
    assert int("1011", 2) == 11
    assert int("1101", 2) == 8 + 4 + 1 == 13 != 11


@check("CALC.REGOLA_SEGNI")
def _():
    assert (-4) * (-3) == 12 != -12
    assert (-12) + 5 == -7 != 7


@check("CALC.RESTO_DIVISIONE")
def _():
    assert 100 == 14 * 7 + 2 and 2 < 7
    assert 100 == 13 * 7 + 9 and 9 >= 7
    assert 105 - 100 == 5 != 100 % 7


@check("CALC.SCOMPOSIZIONE_PRIMI")
def _():
    assert 84 == 2**2 * 3 * 7
    assert 2 * 3 * 7 == 42 != 84


@check("CALC.CONFRONTO_NUMERI")
def _():
    from sympy import sqrt as _sqrt
    assert Rational(7, 10) > Rational(65, 100)
    assert Rational(13, 20) < Rational(7, 10) and 13 > 7
    assert _sqrt(10) < Rational(32, 10) and Rational(32, 10)**2 == Rational(1024, 100)


@check("CALC.DIVISIONE_FRAZIONI")
def _():
    assert Rational(5, 6) / Rational(10, 9) == Rational(5, 6) * Rational(9, 10) == Rational(3, 4)
    assert Rational(5, 6) * Rational(10, 9) == Rational(25, 27)
    assert Rational(6, 5) * Rational(10, 9) == Rational(4, 3)


@check("CALC.PORTARE_FUORI")
def _():
    from sympy import sqrt as _sqrt
    assert _sqrt(48) == 4 * _sqrt(3) and (4 * _sqrt(3))**2 == 48
    assert (16 * _sqrt(3))**2 == 768 and 16 * _sqrt(3) != _sqrt(48)


@check("CALC.SOLO_NUMERATORE")
def _():
    from sympy import sqrt as _sqrt
    assert 10 / _sqrt(5) == 10 * _sqrt(5) / 5 == 2 * _sqrt(5)
    assert 10 * _sqrt(5) == 5 * (2 * _sqrt(5))


@check("CALC.ESPONENTE_FRAZIONARIO")
def _():
    from sympy import sqrt as _sqrt, cbrt as _cbrt
    assert Integer(8) ** Rational(2, 3) == _cbrt(8**2) == _cbrt(8)**2 == 4
    assert 8 * Rational(2, 3) == Rational(16, 3) and _sqrt(8**3) == 16 * _sqrt(2) and 8**2 == 64


@check("CALC.POTENZA_DI_DIECI")
def _():
    assert Rational("3.45") * 10**5 == 345000 and Rational("3.45") * 10**3 != 345000
    assert 15 * 10 == Rational("1.5") * 10**2 and Rational("1.5") * 10**0 != 150
    assert Rational("7.3") >= 5  # ordine di grandezza 10^(4+1)


@check("CALC.ARROTONDAMENTO")
def _():
    from decimal import Decimal, ROUND_HALF_UP
    assert Decimal("2.4651").quantize(Decimal("0.1"), rounding=ROUND_HALF_UP) == Decimal("2.5")
    assert Decimal("0.04567").quantize(Decimal("0.001"), rounding=ROUND_HALF_UP) == Decimal("0.046")


@check("CALC.PERCENTUALE")
def _():
    assert Rational(40 - 50, 50) == Rational(-20, 100) and Rational(-10, 40) == Rational(-25, 100)
    assert 80 * Rational(85, 100) == 68 and 80 - 15 == 65 and 80 * Rational(15, 100) == 12


@check("ALG.RACCOGLIMENTO")
def _():
    assert eq(3 * x * (2 * x + 3), 6 * x**2 + 9 * x)
    assert eq(3 * x * (2 * x + 9), 6 * x**2 + 27 * x) and ne(3 * x * (2 * x + 9), 6 * x**2 + 9 * x)
    assert eq(x * (x + 1), x**2 + x) and ne(x * x, x**2 + x)


@check("ALG.SEGNI_FATTORI")
def _():
    assert factor(x**2 - 5 * x + 6) == (x - 2) * (x - 3)
    assert eq((x + 2) * (x + 3), x**2 + 5 * x + 6) and ne((x + 2) * (x + 3), x**2 - 5 * x + 6)
    assert factor(x**2 - 6 * x + 9) == (x - 3) ** 2 and ne((x + 3) ** 2, x**2 - 6 * x + 9)
    # Somma s e prodotto p di m e n: (x+m)(x+n) = x² + (m+n)x + mn.
    m, k = symbols("m k")
    assert expand((x + m) * (x + k) - (x**2 + (m + k) * x + m * k)) == 0


@check("ALG.GRADO_MANCANTE")
def _():
    p = x**3 - 7 * x + 6
    assert ruffini([1, 0, -7, 6], 1) == ([1, 1, -6], 0)
    assert div(p, x - 1, x) == (x**2 + x - 6, 0)
    # Senza lo zero: 1, −7, 6 diviso per x − 1 dà x − 6 con resto 0, ma (x − 6)(x − 1) non è p.
    assert ruffini([1, -7, 6], 1) == ([1, -6], 0)
    assert ne((x - 6) * (x - 1), p)


@check("ALG.TERMINE_SENZA_DENOMINATORE")
def _():
    left = (x - 1) / 2 - (x + 1) / 3
    assert solve(Eq(left, 1), x) == [11]
    assert solve(Eq(3 * (x - 1) - 2 * (x + 1), 1), x) == [6]
    assert ne(left.subs(x, 6), 1)


@check("ALG.COEFFICIENTE_INVERTITO")
def _():
    assert solve(Eq(4 * x, 6), x) == [Rational(3, 2)]
    assert ne(4 * Rational(2, 3), 6) and eq(4 * Rational(2, 3), Rational(8, 3))


@check("ALG.ZERO_PER_X")
def _():
    assert expand(4 * (x - 1) - 2 * (2 * x - 2)) == 0
    assert solveset(Eq(4 * (x - 1), 2 * (2 * x - 2)), x, S.Reals) == S.Reals
    assert expand(2 * (x + 3) - (2 * x + 5)) == 1
    assert solveset(Eq(2 * (x + 3), 2 * x + 5), x, S.Reals) == S.EmptySet


@check("ALG.SOMMA_PRODOTTO")
def _():
    p = 2 * x**2 - 6 * x + 4
    roots = solve(p, x)
    assert sorted(roots) == [1, 2]
    assert sum(roots) == 3 == Rational(6, 2) and roots[0] * roots[1] == 2 == Rational(4, 2)


@check("ALG.INCOGNITA_AUSILIARIA")
def _():
    assert sorted(solve(t**2 - 5 * t + 4, t)) == [1, 4]
    assert sorted(solve(x**4 - 5 * x**2 + 4, x)) == [-2, -1, 1, 2]
    assert (x**4 - 5 * x**2 + 4).subs(x, 4) == 180


@check("ALG.RADICE_DISPARI")
def _():
    assert solveset(Eq(x**3, 8), x, S.Reals) == {2}
    assert solveset(Eq(x**3, -8), x, S.Reals) == {-2}
    assert (-2) ** 3 == -8


@check("ALG.VALORE_ASSOLUTO_CASO")
def _():
    assert solveset(Eq(Abs(x - 1), 3), x, S.Reals) == {-2, 4}


@check("ALG.VALORE_ASSOLUTO_NEGATIVO")
def _():
    assert solveset(Eq(Abs(x - 1), -3), x, S.Reals) == S.EmptySet
    assert Abs(4 - 1) == 3


@check("ALG.PARAMETRO_COEFFICIENTE")
def _():
    k = symbols("k", real=True)
    delta = expand(2**2 - 4 * (k - 1) * 1)
    assert delta == 8 - 4 * k
    assert solve(Eq(2 * x + 1, 0), x) == [Rational(-1, 2)]
    assert ineq(8 - 4 * x > 0) == Interval.open(-oo, 2)


@check("ALG.SISTEMA_TERMINI_NOTI")
def _():
    y = symbols("y")
    assert 3 * (-2) - 6 * (-1) == 0
    assert 2 * 2 != 5
    assert solve([3 * x - y - 2, 6 * x - 2 * y - 5], [x, y], dict=True) == []


@check("AN.DERIVATA_QUOZIENTE")
def _():
    f, g = x, x + 1
    assert eq(diff(f / g, x), 1 / (x + 1) ** 2)
    assert eq((diff(f, x) * g - f * diff(g, x)) / g**2, 1 / (x + 1) ** 2)
    assert diff(f, x) / diff(g, x) == 1 and ne(diff(f / g, x), 1)
    # La formula in generale, con due funzioni qualsiasi.
    from sympy import Function

    F, G = Function("F")(x), Function("G")(x)
    assert simplify(diff(F / G, x) - (diff(F, x) * G - F * diff(G, x)) / G**2) == 0


@check("ALIN.GAUSS_TERMINE_NOTO")
def _():
    M = Matrix([[1, 1], [2, 3]])
    assert M.solve(Matrix([3, 8])) == Matrix([1, 2])
    # R2 → R2 − 2R1 sulla sola matrice dei coefficienti: [[1, 1], [0, 1]], con i termini noti lasciati (3, 8).
    reduced = Matrix([[1, 1], [0, 1]])
    assert reduced.solve(Matrix([3, 8])) == Matrix([-5, 8])
    assert 2 * (-5) + 3 * 8 == 14 != 8 and 8 - 2 * 3 == 2


@check("ALIN.DET_SEGNI")
def _():
    p, q, u, v = symbols("p q u v")
    assert Matrix([[p, q], [u, v]]).det() == p * v - q * u
    M = Matrix([[2, 3], [1, 4]])
    assert M.det() == 5 == 2 * 4 - 3 * 1 and 2 * 4 + 3 * 1 == 11
    # Sviluppo di Laplace lungo la prima riga di una matrice generica 3×3: segni +, −, +.
    generic = Matrix(3, 3, symbols("m0:9"))
    laplace = sum((-1) ** j * generic[0, j] * generic.minor_submatrix(0, j).det() for j in range(3))
    assert expand(laplace - generic.det()) == 0


@check("ALIN.DET_DIAGONALE")
def _():
    assert Matrix([[2, 3], [1, 4]]).det() == 5 != 2 * 4
    assert Matrix([[2, 3], [0, 4]]).det() == 8 == 2 * 4
    p, q, u = symbols("p q u")
    assert Matrix([[p, q], [0, u]]).det() == p * u


@check("AN.CONFRONTO_INFINITI")
def _():
    assert limit((3 * n**2 + 1) / (n**3 + 2), n, oo) == 0
    assert limit((3 * n**2 + 1) / (2 * n**2 + 5), n, oo) == Rational(3, 2)
    assert limit(n**5 / 2**n, n, oo) == 0  # l'esponenziale batte la potenza


@check("AN.FATTORE_LIMITATO")
def _():
    m = symbols("m", positive=True, integer=True)
    assert limit(1 / n, n, oo) == 0  # i due carabinieri ±1/n
    even = (n / (n + 1)).subs(n, 2 * m)
    odd = -(n / (n + 1)).subs(n, 2 * m + 1)
    assert limit(even, m, oo) == 1 and limit(odd, m, oo) == -1


@check("AN.LIMITE_NOTEVOLE")
def _():
    assert limit(sin(3 * x) / x, x, 0) == 3
    assert limit(sin(x) / x, x, 0) == 1
    assert limit((1 + 2 / n) ** n, n, oo) == E**2
    assert limit((1 + 1 / n) ** n, n, oo) == E


@check("AN.SEGNO_INFINITO")
def _():
    assert limit(1 / (x - 2), x, 2, "-") == -oo
    assert limit(1 / (x - 2), x, 2, "+") == oo
    assert limit((1 - n**2) / (n + 3), n, oo) == -oo


@check("AN.TAYLOR_SVILUPPO")
def _():
    assert series(sin(x), x, 0, 4).removeO() == x - x**3 / 6
    assert series(cos(x), x, 0, 3).removeO() == 1 - x**2 / 2
    assert series(sin(2 * x), x, 0, 4).removeO() == 2 * x - Rational(4, 3) * x**3
    assert series(log(1 + x), x, 0, 4).removeO() == x - x**2 / 2 + x**3 / 3
    assert series(exp(x), x, 0, 4).removeO() == 1 + x + x**2 / 2 + x**3 / 6


@check("AN.PRIMITIVA_ELEMENTARE")
def _():
    assert integrate(x**3, x) == x**4 / 4
    assert diff(x**3, x) == 3 * x**2 and diff(x**4, x) != x**3
    assert integrate(sin(x), x) == -cos(x) and integrate(cos(x), x) == sin(x)
    # ln|x| è una primitiva di 1/x anche per x < 0: controllo in punti dei due segni.
    for value in (Rational(-7, 2), Rational(-1, 3), Rational(2, 5), Integer(4)):
        assert simplify(diff(log(Abs(x)), x).subs(x, value) - 1 / value) == 0


@check("AN.SOSTITUZIONE_FATTORE")
def _():
    assert integrate(cos(3 * x), x) == sin(3 * x) / 3
    assert diff(sin(3 * x) / 3, x) == cos(3 * x)
    assert diff(sin(3 * x), x) != cos(3 * x) and diff(3 * sin(3 * x), x) != cos(3 * x)


@check("AN.INTEGRAZIONE_PARTI")
def _():
    assert simplify(integrate(x * exp(x), x) - (x * exp(x) - exp(x))) == 0
    assert simplify(diff(x * exp(x) - exp(x), x) - x * exp(x)) == 0
    assert simplify(diff(x * exp(x) + exp(x), x) - (x * exp(x) + 2 * exp(x))) == 0


@check("AN.INTEGRALE_PRODOTTO")
def _():
    assert simplify(diff(x * sin(x) + cos(x), x) - x * cos(x)) == 0
    wrong = integrate(x, x) * integrate(cos(x), x)
    assert wrong == x**2 / 2 * sin(x)
    assert simplify(diff(wrong, x) - (x * sin(x) + x**2 / 2 * cos(x))) == 0
    assert simplify(diff(wrong, x) - x * cos(x)) != 0


@check("AN.FRATTI_SEMPLICI")
def _():
    f = 1 / ((x - 1) * (x + 2))
    assert simplify(f - Rational(1, 3) * (1 / (x - 1) - 1 / (x + 2))) == 0
    good = diff(Rational(1, 3) * (log(Abs(x - 1)) - log(Abs(x + 2))), x)
    bad = diff(log(Abs((x - 1) * (x + 2))), x)
    for value in (Integer(-5), Rational(-1, 2), Rational(1, 3), Rational(7, 2)):
        assert simplify(good.subs(x, value) - f.subs(x, value)) == 0
        assert simplify(bad.subs(x, value) - f.subs(x, value)) != 0
    assert simplify(diff(atan(x / 2) / 2, x) - 1 / (x**2 + 4)) == 0
    assert simplify(diff(atan(x / 2), x) - 1 / (x**2 + 4)) != 0
    assert simplify(diff(atan(x / a) / a, x) - 1 / (x**2 + a**2)) == 0


@check("AN.ESTREMI_INTEGRALE")
def _():
    assert integrate(2 * x, (x, 1, 2)) == 4 - 1 == 3
    assert integrate(sin(x), (x, 0, pi)) == 2
    F = -cos(x)
    assert F.subs(x, pi) == 1 and F.subs(x, 0) == -1


@check("AN.SOGLIA_CONVERGENZA")
def _():
    assert Sum(1 / sqrt(n), (n, 1, oo)).is_convergent() is S.false
    assert integrate(1 / sqrt(x), (x, 0, 1)) == 2
    assert integrate(1 / x**2, (x, 1, oo)) == 1
    assert integrate(1 / x**2, (x, 0, 1)) == oo
    assert integrate(1 / x, (x, 1, oo)) == oo and integrate(1 / x, (x, 0, 1)) == oo
    assert Sum(1 / n, (n, 1, oo)).is_convergent() is S.false
    assert Sum(1 / n**2, (n, 1, oo)).is_convergent() is S.true
    assert Sum(Rational(1, 2) ** n, (n, 0, oo)).is_convergent() is S.true
    assert Sum(Rational(3, 2) ** n, (n, 0, oo)).is_convergent() is S.false


@check("AN.IMPROPRIO_SINGOLARITA")
def _():
    F = -1 / x
    assert F.subs(x, 1) - F.subs(x, -1) == -2
    assert integrate(1 / x**2, (x, 0, 1)) == oo


@check("AN.CRITERIO_INCONCLUDENTE")
def _():
    assert limit((1 / (n + 1)) / (1 / n), n, oo) == 1
    assert limit((1 / (n + 1) ** 2) / (1 / n**2), n, oo) == 1
    assert Sum(1 / n, (n, 1, oo)).is_convergent() is S.false
    assert Sum(1 / n**2, (n, 1, oo)).is_convergent() is S.true


@check("AN.CONFRONTO_VERSO")
def _():
    for k in range(1, 50):
        assert Rational(1, k**2) <= Rational(1, k)
        assert Rational(1, k**2 + 1) <= Rational(1, k**2)
    assert Sum(1 / n, (n, 1, oo)).is_convergent() is S.false
    assert Sum(1 / n**2, (n, 1, oo)).is_convergent() is S.true
    assert Sum(1 / (n**2 + 1), (n, 1, oo)).is_convergent() is S.true


@check("AN.LEIBNIZ_IPOTESI")
def _():
    assert limit(n / (n + 1), n, oo) == 1
    assert Sum((-1) ** n * n / (n + 1), (n, 1, oo)).is_convergent() is S.false
    assert Sum((-1) ** n / n, (n, 1, oo)).is_convergent() is S.true
    assert limit(1 / n, n, oo) == 0 and simplify(1 / n - 1 / (n + 1)).is_positive


@check("AN.CONVERGENZA_ASSOLUTA")
def _():
    assert Sum((-1) ** n / n, (n, 1, oo)).is_convergent() is S.true
    assert Sum((-1) ** n / n, (n, 1, oo)).is_absolutely_convergent() is S.false
    assert Sum((-1) ** n / n**2, (n, 1, oo)).is_absolutely_convergent() is S.true


@check("AN.EDO_COSTANTE")
def _():
    good = c * exp(x**2)
    assert simplify(diff(good, x) - 2 * x * good) == 0
    bad = exp(x**2) + c
    assert simplify(diff(bad, x) - 2 * x * exp(x**2)) == 0
    assert simplify(2 * x * bad - (2 * x * exp(x**2) + 2 * c * x)) == 0
    assert simplify(diff(bad, x) - 2 * x * bad) != 0


@check("AN.EDO_SEPARAZIONE")
def _():
    good = c * exp(x**2)
    assert simplify(diff(good, x) - 2 * x * good) == 0
    bad = x**2 + c
    assert diff(bad, x) == 2 * x and expand(2 * x * bad) == 2 * x**3 + 2 * c * x
    assert simplify(diff(bad, x) - 2 * x * bad) != 0


@check("AN.EDO_FATTORE_INTEGRANTE")
def _():
    good = 2 + c * exp(-2 * x)
    assert simplify(diff(good, x) + 2 * good - 4) == 0
    assert simplify(exp(-2 * x) * (integrate(4 * exp(2 * x), x) + c) - good) == 0
    bad = exp(2 * x) * (integrate(4 * exp(-2 * x), x) + c)
    assert simplify(bad - (-2 + c * exp(2 * x))) == 0
    assert simplify(diff(bad, x) + 2 * bad - (4 * c * exp(2 * x) - 4)) == 0


@check("AN.EDO_CARATTERISTICA")
def _():
    lam = symbols("lam")
    assert solve(lam**2 - 4 * lam + 4, lam) == [2]
    good = (a + b * x) * exp(2 * x)
    assert simplify(diff(good, x, 2) - 4 * diff(good, x) + 4 * good) == 0
    assert simplify(a * exp(2 * x) + b * exp(2 * x) - (a + b) * exp(2 * x)) == 0
    assert set(solve(lam**2 + 4, lam)) == {2 * I, -2 * I}
    osc = a * cos(2 * x) + b * sin(2 * x)
    assert simplify(diff(osc, x, 2) + 4 * osc) == 0
    wrong = a * exp(2 * x) + b * exp(-2 * x)
    assert simplify(diff(wrong, x, 2) + 4 * wrong) != 0


@check("AN.EDO_PARTICOLARE")
def _():
    hom = a * exp(x) + b * exp(-x)
    assert simplify(diff(hom, x, 2) - hom) == 0
    A = symbols("A")
    assert solve(simplify((diff(A * exp(2 * x), x, 2) - A * exp(2 * x)) / exp(2 * x)) - 1, A) == [Rational(1, 3)]
    y1 = hom + exp(2 * x) / 3
    assert simplify(diff(y1, x, 2) - y1 - exp(2 * x)) == 0
    assert simplify(diff(A * exp(x), x, 2) - A * exp(x)) == 0
    yp = x * exp(x) / 2
    assert simplify(diff(yp, x, 2) - yp - exp(x)) == 0


@check("AN.CAUCHY_CONDIZIONI")
def _():
    good = 3 * exp(2 * x)
    assert simplify(diff(good, x) - 2 * good) == 0 and good.subs(x, 0) == 3
    bad = exp(2 * x) + 2
    assert bad.subs(x, 0) == 3
    assert diff(bad, x) == 2 * exp(2 * x) and expand(2 * bad) == 2 * exp(2 * x) + 4


@check("CALC.RAPPORTO_PARTE_TUTTO")
def _():
    men, women = 3, 5
    assert Fraction(men, men + women) == Fraction(3, 8) == Fraction(375, 1000)
    assert Fraction(men, women) == Fraction(60, 100) != Fraction(3, 8)
    # In generale: a = k·p, b = k·q, qualunque sia k.
    assert simplify(a * c / (a * c + b * c) - a / (a + b)) == 0


@check("LOG.DATI_INSUFFICIENTI")
def _():
    factor_ = Fraction(120, 100) * Fraction(50, 100)
    assert factor_ == Fraction(6, 10) and factor_ - 1 == Fraction(-40, 100)
    assert 100 * factor_ == 60 and 50 * factor_ == 30
    assert Fraction(60 - 100, 100) == Fraction(30 - 50, 50) == Fraction(-40, 100)


@check("LOG.DA_UN_ESEMPIO")
def _():
    both = [n for n in range(1, 500) if n % 4 == 0 and n % 6 == 0]
    assert both[0] == 12 and 12 % 8 != 0
    assert 24 in both and 24 == 3 * 8
    assert all(n % 12 == 0 for n in both)


@check("GEO.RAGGIO_DIAMETRO")
def _():
    r_ = 5
    # Quadrato con i vertici sulla circonferenza: (±r, 0), (0, ±r); l'area con la formula di Gauss.
    square = [(r_, 0), (0, r_), (-r_, 0), (0, -r_)]
    area = Fraction(sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(square, square[1:] + square[:1])), 2)
    assert area == 50 == Fraction((2 * r_) ** 2, 2)
    assert Fraction(r_**2, 2) == Fraction(25, 2) == area / 4


@check("LOG.RISPOSTA_IMPLAUSIBILE")
def _():
    height = 6 * sin(pi / 3)
    assert simplify(height - 3 * sqrt(3)) == 0 and abs(float(height) - 5.2) < 0.05
    assert abs(float(6 * sqrt(3)) - 10.4) < 0.05 and 6 * sqrt(3) > 6 > height


@check("LOG.ALTRA_DOMANDA")
def _():
    luca = symbols("luca")
    assert solve(Eq(4 * luca + 2, 3 * (luca + 2)), luca) == [4]
    assert (4 * 4, 4 + 2, 4 * 4 + 2) == (16, 6, 18) and 18 == 3 * 6


def catalog_codes():
    source = (Path(__file__).resolve().parent.parent / "src" / "errori" / "catalog.ts").read_text(encoding="utf-8")
    return re.findall(r'^\s+code: "([A-Z]+\.[A-Z0-9_]+)"', source, flags=re.MULTILINE)


def main():
    codes = catalog_codes()
    missing = [c for c in codes if c not in CHECKS]
    extra = [c for c in CHECKS if c not in codes]
    failures = []
    for code in codes:
        fn = CHECKS.get(code)
        if fn is None:
            continue
        try:
            fn()
        except Exception as error:  # noqa: BLE001 - si segnala qualsiasi problema
            failures.append((code, f"{type(error).__name__}: {error}"))
    for code in missing:
        print(f"MANCA il controllo per {code}")
    for code in extra:
        print(f"CONTROLLO senza voce nel catalogo: {code}")
    for code, message in failures:
        print(f"ERRORE in {code}: {message}")
    ok = len(codes) - len(missing) - len(failures)
    print(f"\n{ok}/{len(codes)} esempi verificati")
    return 1 if (missing or extra or failures) else 0


if __name__ == "__main__":
    sys.exit(main())
