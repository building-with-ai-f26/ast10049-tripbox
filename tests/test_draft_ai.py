import base64
from copy import deepcopy
import json
import unittest
from unittest.mock import patch

import server
from draft_ai import prepare_draft_request, validate_draft_response

IMAGE = 'data:image/jpeg;base64,' + base64.b64encode(b'\xff\xd8\xffsynthetic').decode()


def request_body():
    return {
        'sheets': [{'ids': [1, 2], 'image': IMAGE}, {'ids': [3, 4], 'image': IMAGE}],
        'style': IMAGE,
        'slots': {'post': 3, 'story': 2, 'book': 4, 'frame': 1},
        'preferences': {'mix': 'balanced', 'color': 'soft', 'frame': [8, 10]},
    }


def response_body():
    return {
        'groups': [
            {'best': 2, 'alternates': [1, 3], 'subject': 'scenery', 'reason': 'Cleaner framing'},
            {'best': 4, 'alternates': [], 'subject': 'people', 'reason': 'Clear expression'},
        ],
        'order': {'post': [4, 2], 'story': [2, 4], 'book': [2, 4], 'frame': [4]},
    }


def envelope(body):
    return {'choices': [{'message': {'content': json.dumps(body)}}]}


class DraftTests(unittest.TestCase):
    def test_request_covers_both_sheets_and_style_reference(self):
        data = request_body()
        payload, ids, slots = prepare_draft_request(data, server.image_url, server.MODEL)
        self.assertEqual(ids, {1, 2, 3, 4})
        self.assertEqual(slots, data['slots'])
        images = [part for part in payload['messages'][1]['content'] if part['type'] == 'image_url']
        self.assertEqual(len(images), 3)

    def test_rejects_repeated_roster_ids_and_remote_images(self):
        data = request_body()
        data['sheets'][1]['ids'] = [2, 4]
        with self.assertRaises(ValueError):
            prepare_draft_request(data, server.image_url, server.MODEL)
        data = request_body()
        data['style'] = 'https://example.org/image.jpg'
        with self.assertRaises(ValueError):
            prepare_draft_request(data, server.image_url, server.MODEL)

    def test_accepts_grouping_across_sheets_and_preserves_each_order(self):
        response = response_body()
        clean = validate_draft_response(envelope(response), {1, 2, 3, 4}, request_body()['slots'])
        self.assertEqual(clean, response)

    def test_rejects_missing_candidates_and_invalid_picks(self):
        for field, value in [('alternate', 1), ('unknown', 99), ('repeated', 4)]:
            with self.subTest(field=field):
                response = response_body()
                response['order']['post'] = [4, value]
                with self.assertRaises(ValueError):
                    validate_draft_response(envelope(response), {1, 2, 3, 4}, request_body()['slots'])
        response = deepcopy(response_body())
        response['groups'][0]['alternates'].remove(3)
        with self.assertRaises(ValueError):
            validate_draft_response(envelope(response), {1, 2, 3, 4}, request_body()['slots'])

    def test_hosted_model_cannot_switch_to_a_paid_variant(self):
        with patch.dict(server.os.environ, {'RENDER': 'true', 'OPENROUTER_MODEL': 'provider/paid'}):
            self.assertIsNone(server.active_model())
        with patch.dict(server.os.environ, {'RENDER': 'true', 'OPENROUTER_MODEL': server.MODEL}):
            self.assertEqual(server.active_model(), server.MODEL)
