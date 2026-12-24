//! Puente entre la app y copyist (https://github.com/fermata-music/copyist, MIT o Apache-2.0):
//! recibe los bytes de un PDF y devuelve un JSON con la partitura en MusicXML y lo que no se ha podido leer.
use std::alloc::{alloc, dealloc, Layout};

fn capa(n: usize) -> Layout { Layout::from_size_align(n.max(1), 8).unwrap() }

#[no_mangle]
pub extern "C" fn pide(n: usize) -> *mut u8 { unsafe { alloc(capa(n)) } }

#[no_mangle]
pub unsafe extern "C" fn suelta(p: *mut u8, n: usize) { dealloc(p, capa(n)) }

/// Lee el PDF de `n` bytes en `p`. Devuelve dónde está la respuesta: cuatro bytes con su largo y, detrás, el JSON.
#[no_mangle]
pub unsafe extern "C" fn lee(p: *const u8, n: usize) -> *mut u8 {
    let pdf = std::slice::from_raw_parts(p, n);
    let json = match fm_vector::read_pdf_review(pdf) {
        Ok(r) => r.to_json(),
        Err(e) => format!("{{\"no\":{}}}", texto(&e.why)),
    };
    let b = json.as_bytes();
    let q = alloc(capa(b.len() + 4));
    std::ptr::copy_nonoverlapping((b.len() as u32).to_le_bytes().as_ptr(), q, 4);
    std::ptr::copy_nonoverlapping(b.as_ptr(), q.add(4), b.len());
    q
}

fn texto(s: &str) -> String {
    let mut o = String::from("\"");
    for c in s.chars() {
        match c {
            '"' | '\\' => { o.push('\\'); o.push(c) }
            c if (c as u32) < 32 => o.push(' '),
            c => o.push(c),
        }
    }
    o.push('"');
    o
}
