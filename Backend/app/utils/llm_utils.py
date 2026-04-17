
def get_llm_answer(client, model_name, messages, guided_json=None):
    """
    Realiza la petición al proveedor y devuelve la respuesta
    del llm
    """
    answer = client.chat.completions.create(
        model=model_name,
        messages=messages,
        temperature=1.0,
        extra_body={
            # 'repetition_penalty': 1,
            # 'top_p': 0.95,
            # 'frequency_penalty': 0,
            # 'presence_penalty': 0,
            # 'top_k': 64,
            # 'min_p': 0.0,
            # 'do_sample': True,
            # 'seed':42,
            'max_tokens': 4096,
            'guided_json': guided_json,
            'usage': {'include': True}
        })

    return answer.choices[0].message.content.strip()
