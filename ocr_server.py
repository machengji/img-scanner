#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
PaddleOCR 服务器
提供 HTTP API 接口供 Electron 应用调用
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
from paddleocr import PaddleOCR
import os
import sys

app = Flask(__name__)
CORS(app)  # 允许跨域请求

# 初始化 PaddleOCR
# use_angle_cls=True 表示使用方向分类器
# lang='ch' 表示中英文混合识别
print("正在初始化 PaddleOCR...")
ocr = PaddleOCR(use_angle_cls=True, lang='ch', show_log=False)
print("PaddleOCR 初始化完成!")

@app.route('/health', methods=['GET'])
def health_check():
    """健康检查接口"""
    return jsonify({
        'status': 'ok',
        'message': 'PaddleOCR 服务运行正常'
    })

@app.route('/ocr', methods=['POST'])
def recognize_text():
    """
    OCR 识别接口
    接收图片路径,返回识别的文本
    """
    try:
        data = request.get_json()
        image_path = data.get('image_path')
        
        if not image_path:
            return jsonify({
                'success': False,
                'error': '未提供图片路径'
            }), 400
        
        # 检查文件是否存在
        if not os.path.exists(image_path):
            return jsonify({
                'success': False,
                'error': f'图片文件不存在: {image_path}'
            }), 404
        
        # 执行 OCR 识别
        result = ocr.ocr(image_path, cls=True)
        
        # 提取所有识别的文本
        text_lines = []
        if result and result[0]:
            for line in result[0]:
                if line and len(line) >= 2:
                    # line[1] 是 (文本, 置信度) 元组
                    text_lines.append(line[1][0])
        
        # 合并所有文本行
        full_text = '\n'.join(text_lines)
        
        return jsonify({
            'success': True,
            'text': full_text,
            'lines_count': len(text_lines)
        })
        
    except Exception as e:
        print(f"OCR 错误: {str(e)}", file=sys.stderr)
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

if __name__ == '__main__':
    print("=" * 50)
    print("PaddleOCR 服务器启动中...")
    print("服务地址: http://localhost:5000")
    print("=" * 50)
    app.run(host='127.0.0.1', port=5000, debug=False)
