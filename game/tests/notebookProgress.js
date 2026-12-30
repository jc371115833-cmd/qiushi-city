import assert from 'node:assert/strict'
import test from 'node:test'

export function testNotebookProgress(campus, createPassport, indices, labels) {
  const { id, stops } = campus
  test(id + ' 手记按地标推进，切换校区后恢复，直接试玩不解锁印章', () => {
    let saved
    const load = () => createPassport(campus, () => saved, data => { saved = data })
    const book = load()
    assert.equal(book.goal, null)
    book.guide(true)
    assert.deepEqual(book.route.map(({ label }) => label), labels)
    const [label, x, z] = stops[indices[0]]
    assert.deepEqual(book.goal, { index: indices[0], label, x, z })
    book.win(90, true)
    book.win(42, true)
    assert.equal(book.state.practice, 90)
    assert.equal(load().state.next, 0)
    assert.ok(book.win(98))
    const next = load()
    assert.equal(next.goal.index, indices[1])
    next.win(85)
    assert.equal(next.goal.index, indices[2])
    next.win(90)
    assert.equal(next.goal, null)
    assert.deepEqual(load().state.best, [98, 85, 90])
    next.guide(true)
    next.win(95)
    next.guide(false)
    assert.equal(load().goal, null)
    assert.deepEqual(load().state.best, [98, 85, 90])
  })
}
