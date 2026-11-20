import { doc, getDoc, setDoc } from 'firebase/firestore'
import { db } from './firebase.js'

export async function carregarCarrinhoDoUsuario(uid) {
  const documento = await getDoc(doc(db, 'carrinhos', uid))
  const itens = documento.exists() ? documento.data().itens : []
  return Array.isArray(itens) ? itens : []
}

export async function salvarCarrinhoDoUsuario(uid, itens) {
  await setDoc(doc(db, 'carrinhos', uid), { itens })
}
