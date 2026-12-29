// Formulário de novo chamado (React).
// O componente só monta os campos e repassa os dados ao domínio (`criarChamado`).
// Todas as regras de validação ficam em src/domain.
// Os erros de validação devolvidos pelo domínio são exibidos ao lado dos campos.
import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useDataAtual, useUsuarioAtual } from '../contexto';
import { CATEGORIAS, PRIORIDADES } from '../domain/constantes';
import type { Categoria, Prioridade } from '../domain/constantes';
import { criarChamado } from '../domain/modelo-chamado';
import type { Chamado, DadosNovoChamado } from '../domain/modelo-chamado';
import { HASH_LISTA } from './rotas';

// Ordem dos campos editáveis: define qual recebe o foco quando há erros.
const ORDEM_DOS_CAMPOS = [
  'titulo',
  'descricao',
  'categoria',
  'prioridade',
] as const;

const MENSAGEM_FALHA_AO_SALVAR =
  'Não foi possível salvar o chamado. Tente novamente.';

// Campo -> mensagem. Guarda só o primeiro erro de cada campo.
type ErrosPorCampo = Record<string, string>;

type PropriedadesFormulario = {
  // Chamado só quando os dados são válidos. Se lançar erro, mostramos a falha.
  aoCriar: (chamado: Chamado) => void;
};

/** Mensagem de erro logo abaixo de um campo editável (se houver erro). */
function ErroDoCampo({
  campo,
  erros,
}: {
  campo: string;
  erros: ErrosPorCampo;
}) {
  if (!(campo in erros)) {
    return null;
  }
  return (
    <p id={`erro-${campo}`} className="erro-campo">
      {erros[campo]}
    </p>
  );
}

export function FormularioNovoChamado({ aoCriar }: PropriedadesFormulario) {
  // O solicitante é o usuário atual; o hook redesenha quando ele muda.
  const usuario = useUsuarioAtual();
  const obterDataAtual = useDataAtual();

  // Campos não controlados: lemos o valor só no envio. Assim, se salvar falhar,
  // o que a pessoa digitou continua na tela.
  const refTitulo = useRef<HTMLInputElement>(null);
  const refDescricao = useRef<HTMLTextAreaElement>(null);
  const refCategoria = useRef<HTMLSelectElement>(null);
  const refPrioridade = useRef<HTMLSelectElement>(null);

  const [erros, setErros] = useState<ErrosPorCampo>({});
  const [falhaAoSalvar, setFalhaAoSalvar] = useState(false);

  // Atributos de acessibilidade de um campo com erro.
  function atributosDeErro(campo: string) {
    if (!(campo in erros)) {
      return {};
    }
    return { 'aria-invalid': true, 'aria-describedby': `erro-${campo}` };
  }

  // Foca o primeiro campo com erro, seguindo a ordem do formulário.
  function focarPrimeiroComErro(errosDoEnvio: ErrosPorCampo) {
    const refs = {
      titulo: refTitulo,
      descricao: refDescricao,
      categoria: refCategoria,
      prioridade: refPrioridade,
    };
    const primeiro = ORDEM_DOS_CAMPOS.find((nome) => nome in errosDoEnvio);
    if (primeiro) {
      refs[primeiro].current?.focus();
    }
  }

  function aoEnviar(evento: FormEvent<HTMLFormElement>) {
    // Evita que o navegador recarregue a página.
    evento.preventDefault();
    setErros({});
    setFalhaAoSalvar(false);

    const dados: DadosNovoChamado = {
      titulo: refTitulo.current?.value ?? '',
      descricao: refDescricao.current?.value ?? '',
      categoria: (refCategoria.current?.value ?? '') as Categoria,
      prioridade: (refPrioridade.current?.value ?? '') as Prioridade,
      solicitante: usuario.nome,
    };

    // A validação e a criação do chamado são regras do domínio.
    const resultado = criarChamado(dados, obterDataAtual());

    // Com erros de validação, nada é salvo e os valores continuam nos campos.
    if (!resultado.sucesso || !resultado.chamado) {
      // Só o primeiro erro de cada campo é mostrado.
      const primeiroErroPorCampo: ErrosPorCampo = {};
      (resultado.erros ?? []).forEach((erro) => {
        if (!(erro.campo in primeiroErroPorCampo)) {
          primeiroErroPorCampo[erro.campo] = erro.mensagem;
        }
      });
      setErros(primeiroErroPorCampo);
      focarPrimeiroComErro(primeiroErroPorCampo);
      return;
    }

    try {
      aoCriar(resultado.chamado);
    } catch {
      // Falha ao salvar: avisa a pessoa e mantém o que ela digitou.
      setFalhaAoSalvar(true);
    }
  }

  // Erros que não pertencem a um campo editável (exceto solicitante), no início.
  const errosGerais = Object.keys(erros).filter(
    (campo) =>
      campo !== 'solicitante' &&
      !(ORDEM_DOS_CAMPOS as readonly string[]).includes(campo),
  );

  return (
    <form className="formulario-novo-chamado" noValidate onSubmit={aoEnviar}>
      {errosGerais.map((campo) => (
        <p key={campo} role="alert">
          {erros[campo]}
        </p>
      ))}

      {falhaAoSalvar && (
        <div className="alerta-formulario">
          <p role="alert">{MENSAGEM_FALHA_AO_SALVAR}</p>
        </div>
      )}

      <div className="campo">
        <label htmlFor="campo-titulo">Título</label>
        <input
          id="campo-titulo"
          name="titulo"
          type="text"
          ref={refTitulo}
          {...atributosDeErro('titulo')}
        />
        <ErroDoCampo campo="titulo" erros={erros} />
      </div>

      <div className="campo">
        <label htmlFor="campo-descricao">Descrição</label>
        <textarea
          id="campo-descricao"
          name="descricao"
          rows={5}
          ref={refDescricao}
          {...atributosDeErro('descricao')}
        />
        <ErroDoCampo campo="descricao" erros={erros} />
      </div>

      <div className="campo">
        <label htmlFor="campo-categoria">Categoria</label>
        <select
          id="campo-categoria"
          name="categoria"
          defaultValue=""
          ref={refCategoria}
          {...atributosDeErro('categoria')}
        >
          <option value="">Selecione a categoria</option>
          {CATEGORIAS.map((categoria) => (
            <option key={categoria} value={categoria}>
              {categoria}
            </option>
          ))}
        </select>
        <ErroDoCampo campo="categoria" erros={erros} />
      </div>

      <div className="campo">
        <label htmlFor="campo-prioridade">Prioridade</label>
        <select
          id="campo-prioridade"
          name="prioridade"
          defaultValue=""
          ref={refPrioridade}
          {...atributosDeErro('prioridade')}
        >
          <option value="">Selecione a prioridade</option>
          {PRIORIDADES.map((prioridade) => (
            <option key={prioridade} value={prioridade}>
              {prioridade}
            </option>
          ))}
        </select>
        <ErroDoCampo campo="prioridade" erros={erros} />
      </div>

      {/* Solicitante: só texto, sem campo para digitar outro nome. */}
      <div className="campo">
        <span>Solicitante: </span>
        <span id="texto-solicitante">{usuario.nome}</span>
        {'solicitante' in erros && <p role="alert">{erros.solicitante}</p>}
      </div>

      <div className="acoes-formulario">
        <button type="submit">Criar chamado</button>
        <a href={HASH_LISTA}>Cancelar</a>
      </div>
    </form>
  );
}
